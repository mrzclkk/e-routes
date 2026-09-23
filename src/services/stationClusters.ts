import Supercluster from 'supercluster';
import { distanceMeters } from '@/utils/geo';
import {
  CLUSTER_MAX_ZOOM,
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
 * z12 ≈ 1,6 km, z14 ≈ 410 m, z15 ≈ 200 m; z ≥ 16 kümeleme yok). Sabit km
 * eşiği her yakınlıkta çalışmaz — bkz. kararlar.md.
 */
export const CLUSTER_RADIUS_PT = 56;
/** Karo birimi = 256 pt (Google/Web Mercator). `radius` bu birimde pt demek. */
export const CLUSTER_EXTENT = 256;
/** Çerçeve kenarına pay — kaydırırken kenardaki balonlar "patlamasın". */
const CERCEVE_PAYI = 0.15;
/** Bu kadar ya da daha az yapraklı kümede yaprak sınırları hesaplanır. */
const SINIR_YAPRAK_TAVANI = 50;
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
    maxZoom: CLUSTER_MAX_ZOOM,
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
  // CLUSTER_MAX_ZOOM + 1 verilince supercluster ham noktaları döndürür.
  // +1e-6: tam zoom çerçevesinde kayan nokta 9.9999999 verip bir alt kademeye düşmesin.
  const zoom = Math.min(Math.floor(zoomForViewport(viewport) + 1e-6), CLUSTER_MAX_ZOOM + 1);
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
        expansionZoom: index.getClusterExpansionZoom(p.cluster_id),
        bounds: count <= SINIR_YAPRAK_TAVANI ? yaprakSinirlari(index, p.cluster_id) : null,
      });
    } else {
      const station = byId.get(p.stationId);
      if (station)
        ogeler.push({ kind: 'station', id: station.id, coords: station.coords, station });
    }
  }
  return ogeler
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
  return gruplar.map(({ oge, ek }) =>
    ek > 0 ? { ...oge, label: `${oge.province} +${ek}` } : oge,
  );
}
