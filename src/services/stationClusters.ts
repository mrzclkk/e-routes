import Supercluster from 'supercluster';
import { distanceMeters } from '@/utils/geo';
import {
  CLUSTER_OFF_ZOOM,
  zoomForViewport,
  type GeoBounds,
  type MapItem,
  type MapViewport,
  type Station,
} from '@/types';

/**
 * İstasyon kümeleme — saf (I/O yok), Vitest'te çalışır.
 *
 * Eşik EKRAN mesafesi: iki istasyon ekranda 56 pt'den yakınsa birleşir. Bu
 * yakınlığa göre gerçek mesafeye döner (spec K7 tablosu: z10 ≈ 6,5 km,
 * z12 ≈ 1,6 km, z14 ≈ 410 m, z15 ≈ 200 m; z ≥ `CLUSTER_OFF_ZOOM` kümeleme
 * yok). Sabit km eşiği her yakınlıkta çalışmaz — bkz. kararlar.md.
 *
 * KESİR ZOOM: supercluster yalnız tam sayı zoom kademesi biliyor. Eskiden aşağı
 * yuvarlanıyordu (z15,9 → kademe 15): 56 pt'lik eşik fiilen 112 pt oluyor,
 * birbirinden ekranın dörtte biri uzaktaki pinler hâlâ kümede kalıp kapanış
 * zoom'unda birden patlıyordu (gerçek veriyle ölçüldü, kararlar.md 2026-10-10). Artık
 * YUKARI yuvarlanıyor: eşik en çok 56 pt, kademeye göre 28–56 pt — küme
 * içindeki hiçbir pin ekranda 56 pt'den uzak değil.
 */
export const CLUSTER_RADIUS_PT = 56;
/** Karo birimi = 256 pt (Google/Web Mercator). `radius` bu birimde pt demek. */
export const CLUSTER_EXTENT = 256;
/** Çerçeve kenarına pay — kaydırırken kenardaki balonlar "patlamasın". */
const CERCEVE_PAYI = 0.15;
/** Bu kadar ya da daha az yapraklı kümede yaprak sınırları hesaplanır. */
const SINIR_YAPRAK_TAVANI = 50;
/**
 * supercluster kademesi tam sayı: kapanış zoom'u kesirliyse (ör. 14,9) kümeli
 * kademeler onun tavanına (15) kadar kurulur; (OFF, tavan] aralığı zaten ham.
 */
const KADEME_TAVANI = Math.ceil(CLUSTER_OFF_ZOOM);
/**
 * ROTA KORİDORU (kümesiz mod, `kumele = false`): üst üste binen pinler ayıklanır.
 * Ölçüm (Android emülatörü, debug, 2026-10-10): İstanbul→Ankara rotasında kümesiz
 * ham pin 250'ye (üst sınır) dayanıyor, kaydırmada kareler %68 takılıyordu
 * (medyan 31 ms); ana haritadaki ~30 pinde %7. Pinler zaten üst üste basıp
 * okunmayan bir zincire dönüşüyordu. Küme balonu geri GELMİYOR: birbirine
 * `KORIDOR_PIN_ARALIGI_PT`'den yakın pinlerden yalnız en güçlüsü çizilir,
 * yakınlaşınca ötekiler ayrı pin olarak çıkar.
 */
export const KORIDOR_PIN_ARALIGI_PT = 36;
/** Bu yakınlıkta ve üstünde (ekran ≲ 1,5 km) koridorda ayıklama yok: hepsi gelir. */
export const KORIDOR_AYIKLAMA_BITIS_ZOOM = 15;
const VARSAYILAN_LIMIT = 250;

type Ozellik = { stationId: string };

export interface StationIndex {
  index: Supercluster<Ozellik>;
  byId: ReadonlyMap<string, Station>;
}

export function buildStationIndex(stations: readonly Station[]): StationIndex {
  const index = new Supercluster<Ozellik>({
    radius: CLUSTER_RADIUS_PT,
    extent: CLUSTER_EXTENT,
    // Tavan kademesi de kümeli: kesir zoom yukarı yuvarlandığı için kapanıştan
    // hemen önceki zoom'lar tavan kademesini kullanıyor. Ham noktalar maxZoom + 1'de.
    maxZoom: KADEME_TAVANI,
    minPoints: 2,
  });
  const byId = new Map<string, Station>();
  index.load(
    stations.map((s) => {
      byId.set(s.id, s);
      return {
        type: 'Feature' as const,
        properties: { stationId: s.id },
        geometry: { type: 'Point' as const, coordinates: [s.coords.longitude, s.coords.latitude] },
      };
    }),
  );
  return { index, byId };
}

function yaprakSinirlari(index: Supercluster<Ozellik>, clusterId: number): GeoBounds | null {
  const yapraklar = index.getLeaves(clusterId, SINIR_YAPRAK_TAVANI);
  if (yapraklar.length === 0) return null;
  const b: GeoBounds = { north: -90, south: 90, east: -180, west: 180 };
  for (const y of yapraklar) {
    const [lon, lat] = y.geometry.coordinates;
    b.north = Math.max(b.north, lat);
    b.south = Math.min(b.south, lat);
    b.east = Math.max(b.east, lon);
    b.west = Math.min(b.west, lon);
  }
  return b;
}

export function queryMapItems(
  { index, byId }: StationIndex,
  viewport: MapViewport,
  limit = VARSAYILAN_LIMIT,
  /**
   * `false` (rota koridoru modu): hiçbir yakınlıkta KÜME yok (kullanıcı: "rota
   * üzerinde küme pin olmasın, istasyonlar direkt gözüksün"); ama
   * `KORIDOR_AYIKLAMA_BITIS_ZOOM`'un altında üst üste binen pinler ayıklanır
   * (`cakismaAyikla`, performans). `limit` yine merkeze en yakın N ile sınırlar.
   */
  kumele = true,
): MapItem[] {
  const { region } = viewport;
  const yariLat = (region.latitudeDelta / 2) * (1 + CERCEVE_PAYI);
  const yariLon = (region.longitudeDelta / 2) * (1 + CERCEVE_PAYI);
  const kutu: [number, number, number, number] = [
    region.longitude - yariLon,
    Math.max(-85, region.latitude - yariLat),
    region.longitude + yariLon,
    Math.min(85, region.latitude + yariLat),
  ];
  // `CLUSTER_OFF_ZOOM` + 1 verilince supercluster ham noktaları döndürür.
  // Kesir zoom YUKARI yuvarlanır (bkz. dosya başı). -1e-6: tam zoom çerçevesinde
  // kayan nokta 10.0000001 verip bir üst kademeye çıkmasın.
  const yakinlik = zoomForViewport(viewport);
  const zoom =
    !kumele || yakinlik >= CLUSTER_OFF_ZOOM
      ? KADEME_TAVANI + 1
      : Math.max(0, Math.ceil(yakinlik - 1e-6));
  const merkez = { latitude: region.latitude, longitude: region.longitude };

  const ogeler: MapItem[] = [];
  for (const f of index.getClusters(kutu, zoom)) {
    const [longitude, latitude] = f.geometry.coordinates;
    const coords = { latitude, longitude };
    const p = f.properties as Ozellik & {
      cluster?: boolean;
      cluster_id?: number;
      point_count?: number;
    };
    if (p.cluster && typeof p.cluster_id === 'number') {
      const count = p.point_count ?? 0;
      ogeler.push({
        kind: 'cluster',
        id: `cluster:${zoom}:${p.cluster_id}`,
        coords,
        count,
        // Tavandan sonra kademe yok (z ≥ OFF'ta ham nokta): açılma zamanı tavanla sınırlı.
        expansionZoom: Math.min(index.getClusterExpansionZoom(p.cluster_id), KADEME_TAVANI),
        bounds: count <= SINIR_YAPRAK_TAVANI ? yaprakSinirlari(index, p.cluster_id) : null,
      });
    } else {
      const station = byId.get(p.stationId);
      if (station)
        ogeler.push({ kind: 'station', id: station.id, coords: station.coords, station });
    }
  }
  // Koridor modu (kümesiz): uzaktan bakışta üst üste binen pinler ayıklanır.
  const aday =
    !kumele && yakinlik < KORIDOR_AYIKLAMA_BITIS_ZOOM
      ? cakismaAyikla(
          ogeler.filter((o): o is IstasyonOgesi => o.kind === 'station'),
          yakinlik,
        )
      : ogeler;
  return aday
    .map((o) => ({ o, d: distanceMeters(merkez, o.coords) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, limit)
    .map((x) => x.o);
}

/** İl balonlarının birleşme eşiği (pt): balon + altındaki il adı etiketi. */
export const PROVINCE_MERGE_PT = 64;

type IlOgesi = Extract<MapItem, { kind: 'province' }>;

/** Web Mercator ekran koordinatı (pt); `dunya` = 360°'nin pt karşılığı. */
function ekranNoktasi(c: { latitude: number; longitude: number }, dunya: number) {
  const sin = Math.sin((c.latitude * Math.PI) / 180);
  return {
    x: ((c.longitude + 180) / 360) * dunya,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * dunya,
  };
}

function sinirBirlesimi(a: GeoBounds, b: GeoBounds): GeoBounds {
  return {
    north: Math.max(a.north, b.north),
    south: Math.min(a.south, b.south),
    east: Math.max(a.east, b.east),
    west: Math.min(a.west, b.west),
  };
}

/**
 * Türkiye görünümünde il balonları: ekranda birbirine `esikPt`'den yakın
 * olanlar büyük olana katılır — sayı toplanır, sınırlar birleşir (dokununca
 * hepsine yakınlaşır), etiket "İstanbul +3". Aksi hâlde batıdaki küçük iller
 * üst üste binip sayılar okunmuyordu. Büyükten küçüğe açgözlü: en kalabalık
 * il yerinde kalır, balon denize kaymaz.
 */
export function mergeProvinceItems(
  items: readonly IlOgesi[],
  viewport: MapViewport,
  esikPt = PROVINCE_MERGE_PT,
): IlOgesi[] {
  const dunya = 256 * 2 ** zoomForViewport(viewport);
  const gruplar: { oge: IlOgesi; x: number; y: number; ek: number }[] = [];
  for (const oge of [...items].sort((a, b) => b.count - a.count)) {
    const { x, y } = ekranNoktasi(oge.coords, dunya);
    const hedef = gruplar.find((g) => Math.hypot(g.x - x, g.y - y) < esikPt);
    if (!hedef) {
      gruplar.push({ oge, x, y, ek: 0 });
      continue;
    }
    hedef.ek += 1;
    hedef.oge = {
      ...hedef.oge,
      count: hedef.oge.count + oge.count,
      bounds: sinirBirlesimi(hedef.oge.bounds, oge.bounds),
    };
  }
  return gruplar.map(({ oge, ek }) => (ek > 0 ? { ...oge, label: `${oge.province} +${ek}` } : oge));
}

type IstasyonOgesi = Extract<MapItem, { kind: 'station' }>;

/**
 * Üst üste binen istasyon pinlerini ayıklar (koridor modu): öncelik sırasıyla
 * (en yüksek `maxPowerKw`, boşsa en sona; eşitte kimlik) gidilip ekranda
 * `aralikPt`'den yakın başka bir SEÇİLMİŞ pin yoksa tutulur. Öncelik merkeze
 * uzaklığa DEĞİL güce bağlı: kaydırırken aynı pinler kalır, pin ekleyip çıkarma
 * (her biri native bitmap) en aza iner. Hücre ızgarasıyla O(n).
 */
export function cakismaAyikla(
  ogeler: readonly IstasyonOgesi[],
  zoom: number,
  aralikPt = KORIDOR_PIN_ARALIGI_PT,
): IstasyonOgesi[] {
  const dunya = 256 * 2 ** zoom;
  const sirali = [...ogeler].sort(
    (a, b) => (b.station.maxPowerKw ?? -1) - (a.station.maxPowerKw ?? -1) || (a.id < b.id ? -1 : 1),
  );
  const hucreler = new Map<string, { x: number; y: number }[]>();
  const tutulan: IstasyonOgesi[] = [];
  for (const oge of sirali) {
    const { x, y } = ekranNoktasi(oge.coords, dunya);
    const cx = Math.floor(x / aralikPt);
    const cy = Math.floor(y / aralikPt);
    let cakisiyor = false;
    for (let dx = -1; dx <= 1 && !cakisiyor; dx++) {
      for (let dy = -1; dy <= 1 && !cakisiyor; dy++) {
        for (const p of hucreler.get(`${cx + dx}:${cy + dy}`) ?? []) {
          if (Math.hypot(p.x - x, p.y - y) < aralikPt) {
            cakisiyor = true;
            break;
          }
        }
      }
    }
    if (cakisiyor) continue;
    const anahtar = `${cx}:${cy}`;
    const liste = hucreler.get(anahtar);
    if (liste) liste.push({ x, y });
    else hucreler.set(anahtar, [{ x, y }]);
    tutulan.push(oge);
  }
  return tutulan;
}
