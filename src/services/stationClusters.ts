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
 * ROTA KORİDORU (`kumele = false`): ekranda birbirine `KORIDOR_PIN_ARALIGI_PT`'den
 * yakın pinler TEK SAYI ROZETİNDE toplanır; yakınlaştıkça ekran mesafesi büyür ve
 * rozet kendiliğinden ayrı pinlere bölünür. Zoom'a bağlı kesin bir kapanış YOK:
 * aynı sahadaki istasyonlar (akaryakıt istasyonunda ZES + Trugo yan yana, birkaç
 * metre arayla) ancak çok yakınlaşınca ayrılabilir; eskiden ≥ z15'te hepsi üst üste
 * çizilip tek pin gibi görünüyordu (kullanıcı, 2026-10-18).
 *
 * Tarihçe: 2026-10-10 koridor hiç kümelenmedi (kullanıcı isteği); 2026-10-11
 * Android'de 250 pin %49–62 takılma yaptı → üst üste binenlerden yalnız en güçlüsü
 * çiziliyordu ve ötekiler SAYISIZ gizleniyordu. Performans kazancı (250 → ~8 öğe)
 * gruplamada da aynen duruyor: öğe sayısı değişmedi, yalnız gizlenenler artık
 * rozetin sayısına yazılıyor.
 */
export const KORIDOR_PIN_ARALIGI_PT = 36;
/** Rozete dokununca varılacak zoom'un üst sınırı (Google'da en çok 21). */
const KORIDOR_ACILMA_ZOOM_TAVANI = 20;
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
   * `false` (rota koridoru modu): supercluster'ın zoom kademeli kümesi YOK, ham
   * noktalar gelir; ekranda `KORIDOR_PIN_ARALIGI_PT`'den yakın olanlar her
   * yakınlıkta tek sayı rozetine toplanır (`cakismaGrupla`). `limit` yine
   * merkeze en yakın N öğeyle sınırlar.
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
  // Koridor modu: üst üste binen pinler sayı rozetine toplanır.
  const aday = kumele
    ? ogeler
    : cakismaGrupla(
        ogeler.filter((o): o is IstasyonOgesi => o.kind === 'station'),
        yakinlik,
      ).map((g) => grupOgesi(g, yakinlik));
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

export interface IstasyonGrubu {
  /** Gruba adını veren en güçlü istasyon (`maxPowerKw`, boşsa en sona, eşitte kimlik). */
  temsilci: IstasyonOgesi;
  /** Temsilci DAHİL, gruptaki bütün istasyonlar. */
  uyeler: IstasyonOgesi[];
  /** Üyelerin temsilciye en uzak olanının ekran mesafesi (pt) — açılma zoom'u için. */
  enUzakPt: number;
}

/**
 * Üst üste binen istasyon pinlerini gruplar (koridor modu): öncelik sırasıyla
 * (en yüksek `maxPowerKw`, boşsa en sona; eşitte kimlik) gidilir; ekranda
 * `aralikPt`'den yakın bir grup varsa (birden fazlaysa en yakını) ona katılır,
 * yoksa yeni grup açar. Öncelik merkeze uzaklığa DEĞİL güce bağlı: kaydırırken
 * aynı pinler temsilci kalır, native bitmap ekleyip çıkarma en aza iner.
 * Hücre ızgarasıyla O(n).
 *
 * Her üye kendi temsilcisinin `aralikPt` içinde: grup ekranda bir pin boyundan
 * büyük bir lekeye dönmez.
 */
export function cakismaGrupla(
  ogeler: readonly IstasyonOgesi[],
  zoom: number,
  aralikPt = KORIDOR_PIN_ARALIGI_PT,
): IstasyonGrubu[] {
  const dunya = 256 * 2 ** zoom;
  const sirali = [...ogeler].sort(
    (a, b) => (b.station.maxPowerKw ?? -1) - (a.station.maxPowerKw ?? -1) || (a.id < b.id ? -1 : 1),
  );
  type Temsilci = { x: number; y: number; grup: IstasyonGrubu };
  const hucreler = new Map<string, Temsilci[]>();
  const gruplar: IstasyonGrubu[] = [];
  for (const oge of sirali) {
    const { x, y } = ekranNoktasi(oge.coords, dunya);
    const cx = Math.floor(x / aralikPt);
    const cy = Math.floor(y / aralikPt);
    let hedef: Temsilci | null = null;
    let hedefMesafe = aralikPt;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const t of hucreler.get(`${cx + dx}:${cy + dy}`) ?? []) {
          const mesafe = Math.hypot(t.x - x, t.y - y);
          if (mesafe < hedefMesafe) {
            hedef = t;
            hedefMesafe = mesafe;
          }
        }
      }
    }
    if (hedef) {
      hedef.grup.uyeler.push(oge);
      hedef.grup.enUzakPt = Math.max(hedef.grup.enUzakPt, hedefMesafe);
      continue;
    }
    const grup: IstasyonGrubu = { temsilci: oge, uyeler: [oge], enUzakPt: 0 };
    const anahtar = `${cx}:${cy}`;
    const liste = hucreler.get(anahtar);
    if (liste) liste.push({ x, y, grup });
    else hucreler.set(anahtar, [{ x, y, grup }]);
    gruplar.push(grup);
  }
  return gruplar;
}

/**
 * Grubu haritaya çizilecek öğeye çevirir: tek üye → olduğu gibi istasyon; birden
 * fazlaysa sayı rozeti (`cluster`). Rozet üyelerin ortalamasında durur (en güçlü
 * istasyonun üstünde değil: sayı bir yeri gösteriyor, bir istasyonu değil).
 *
 * `bounds` bilerek `null`: aynı sahadaki istasyonlar birkaç metre arayla, sınır
 * kutusu neredeyse bir nokta; ona sığdırmak kamerayı en yakın zoom'a fırlatırdı.
 * Bunun yerine `expansionZoom`: en uzak üyenin temsilciden ayrılacağı zoom
 * (aralık oranının log2'si kadar yakınlaşma), tavanı `KORIDOR_ACILMA_ZOOM_TAVANI`
 * (aynı koordinattakiler için sonsuzluğa gitmesin). Çağıran bunu `+ 0,5` pay ile kullanır.
 */
function grupOgesi(grup: IstasyonGrubu, zoom: number): MapItem {
  if (grup.uyeler.length === 1) return grup.temsilci;
  const n = grup.uyeler.length;
  const coords = {
    latitude: grup.uyeler.reduce((t, u) => t + u.coords.latitude, 0) / n,
    longitude: grup.uyeler.reduce((t, u) => t + u.coords.longitude, 0) / n,
  };
  const oran = KORIDOR_PIN_ARALIGI_PT / Math.max(grup.enUzakPt, 1e-3);
  return {
    kind: 'cluster',
    id: `cluster:koridor:${grup.temsilci.id}`,
    coords,
    count: n,
    expansionZoom: Math.min(zoom + Math.log2(oran), KORIDOR_ACILMA_ZOOM_TAVANI),
    bounds: null,
  };
}
