import type { Coords } from '@/types/location';
import type { Station } from '@/types/station';

/**
 * Harita katmanının sözleşmesi (V2, Phase 0). Mirza'nın `useMapStations`'ı
 * üretir, Selim'in harita katmanı çizer. İmzalar Phase 0'da donduruldu — bkz.
 * `docs/superpowers/specs/2026-09-17-v2-apple-haritalar-arayuz-tasarim.md`.
 */

export interface GeoBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

/** Görünen çerçeve + harita genişliği (pt) — zoom hesabı genişliğe bağlı. */
export interface MapViewport {
  region: MapRegion;
  widthPt: number;
}

export type MapItem =
  | { kind: 'station'; id: string; coords: Coords; station: Station }
  | {
      kind: 'cluster';
      id: string;
      coords: Coords;
      count: number;
      /** Bu kümenin açıldığı ilk zoom (supercluster `getClusterExpansionZoom`). */
      expansionZoom: number;
      /** ≤ 50 yapraklı kümede yaprakların sınır kutusu; büyük kümede `null`. */
      bounds: GeoBounds | null;
    }
  | {
      kind: 'province';
      id: string;
      coords: Coords;
      count: number;
      province: string;
      bounds: GeoBounds;
      /** Komşu illerle birleşmişse görünen ad ("İstanbul +3"); yoksa `province`. */
      label?: string;
    };

/** HPC eşiği: bu gücün (kW) üzerindeki DC soketler. */
export const HPC_THRESHOLD_KW = 150;

export type ChargeTier = 'hpc' | 'dc' | 'ac';
export type StationCategory = ChargeTier | 'compatible' | 'all';
export type MapType = 'standard' | 'satellite' | 'hybrid';

/** Bu zoom'un üstünde (≥ 16) kümeleme yok, her istasyon ayrı çizilir. */
export const CLUSTER_MAX_ZOOM = 15;
/** Çerçeve bundan fazla ili kesiyorsa il özeti balonları gösterilir. */
export const MAX_PROVINCES_FOR_STATIONS = 12;

/**
 * Google/Web Mercator zoom'u: dünya genişliği 256·2^z pt.
 * Görünen boylam deltası = genişlikPt·360 / (256·2^z) → z = log2(genişlikPt·360 / (256·delta)).
 */
export function zoomForViewport({ region, widthPt }: MapViewport): number {
  const delta = Math.max(region.longitudeDelta, 1e-12);
  const z = Math.log2((Math.max(widthPt, 1) * 360) / (256 * delta));
  return Math.min(21, Math.max(0, z));
}
