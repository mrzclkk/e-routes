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
  /**
   * Haritanın GERÇEK kamera zoom'u, biliniyorsa. Verilmezse zoom `region`'dan
   * türetilir; bu EĞİMLİ (pitch) kamerada yanlış çıkar: `region`, görünen yamuğun
   * (uzak kenarı yakın kenarın 1,5–2 katı geniş) sınır kutusudur, sürüş
   * kamerasında (eğim 45°, yön dönük) türetilen zoom gerçeğinden ~1 düşük kalıp
   * pinleri olması gerekenden çok gruplatıyordu. Sürüş ekranı kameradan okuyup verir.
   */
  zoom?: number;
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

/**
 * Kümelemenin KAPANDIĞI yakınlık: bu zoom'da ve üstünde (≥ 14,9, ekranda ~1,5 km)
 * kümeleme yok, her istasyon ayrı çizilir. Tek ayar noktası; kesirli olabilir
 * (supercluster kademesi `Math.ceil` ile türetilir, bkz. `stationClusters`).
 *
 * 2026-10-10: kullanıcı telefonda z15–16 arasında "2/3" kümeleri görüp "bu
 * yakınlıkta hepsini göster" dedi; önceki değer 16'ydı. Bedel (gerçek veri,
 * kararlar.md): kümeleme kapatılınca 30 pt'lik pinlerin başka bir pine değme
 * oranı z15'te %34–40, z16'da %16–22 (z17'de %6–9). Geri almak için 16 yap.
 * 14,9 (15 değil): uygulamanın açılış yakınlığı (Google zoom 15) `zoomForViewport`
 * ile ölçülünce 14,99x çıkıyor; tam 15 eşiğinde ilk açılışta kümeler kalıyordu.
 * `StationLayer.etiketliZoom` da aynı eşiği kullanır (eskiden ≥ 15: iOS/Android'de 15,00x/14,99x farkı
 * yüzünden etiketler yalnız iOS'ta çıkıyordu).
 */
export const CLUSTER_OFF_ZOOM = 14.9;
/** Çerçeve bundan fazla ili kesiyorsa il özeti balonları gösterilir. */
export const MAX_PROVINCES_FOR_STATIONS = 12;

/**
 * Google/Web Mercator zoom'u: dünya genişliği 256·2^z pt.
 * Görünen boylam deltası = genişlikPt·360 / (256·2^z) → z = log2(genişlikPt·360 / (256·delta)).
 */
export function zoomForViewport({ region, widthPt, zoom }: MapViewport): number {
  if (zoom !== undefined && Number.isFinite(zoom)) return Math.min(21, Math.max(0, zoom));
  const delta = Math.max(region.longitudeDelta, 1e-12);
  const z = Math.log2((Math.max(widthPt, 1) * 360) / (256 * delta));
  return Math.min(21, Math.max(0, z));
}
