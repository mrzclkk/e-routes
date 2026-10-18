import type { Coords } from '@/types/location';
import type { Station } from '@/types/station';
import { formatDistance } from '@/utils/geo';

/**
 * Bir rota alternatifi.
 *
 * Sağlayıcının (Spec 2A'dan itibaren OSRM `/route`) yanıt şekli doğrudan
 * sızdırılmıyor; sınırda kullanılabilir hâle çevriliyor.
 */
export interface Route {
  /** Yanıttaki sıraya göre üretilir; en hızlı alternatif listenin ilk elemanıdır. */
  id: string;
  distanceMeters: number;
  durationSeconds: number;
  /** Haritaya çizmek için çözülmüş nokta dizisi. */
  points: Coords[];
  /**
   * Ham kodlanmış polyline.
   *
   * Faz 8'de rotaya yakın istasyonları bulmak gerekecek; o hesap için
   * geometriyi yeniden istemek yerine burada saklıyoruz.
   */
  encodedPolyline: string;
  /**
   * Dönüş adımları (OSRM `/route` `steps`). Spec 2A doldurur ama kullanmaz;
   * Spec 2B (NavScreen) manevra banner'ı için tüketir.
   */
  steps: RouteStep[];
  /**
   * Bu rotayı diğer alternatiflerden ayıran yol adı: `"O-4 + O-1"`, `"D100"`.
   * `computeRoutes` doldurur (alternatiflere BAKARAK — tek başına anlamsız);
   * yol adı bulunamazsa yok.
   */
  via?: string;
  /**
   * Adımların ortalama hızı konut/servis sınıfında (≤ 30 km/s) olan kısmın
   * uzunluğu, metre ("arayol"). `computeRoutes` doldurur; `anaYolIndeksi` buna bakar.
   */
  arayolMetre?: number;
  /**
   * `true`: en hızlı DEĞİL ama ana yollardan geçtiği için varsayılan seçilen
   * rota (en çok bir rotada olur). Kartta "Ana yol" diye etiketlenir.
   */
  anaYolOnerisi?: boolean;
}

/**
 * Rota üzerinde tek bir sürüş adımı — OSRM `/route` `steps` öğesi.
 *
 * `maneuver.type` / `modifier` OSRM string sıralı değerleri: type ∈
 * {turn, "new name", depart, arrive, merge, "on ramp", "off ramp", fork,
 *  "end of road", roundabout, rotary, "roundabout turn", continue, ...};
 * modifier ∈ {left, right, "slight left", "slight right", "sharp left",
 *  "sharp right", straight, uturn}. Spec 2B daraltıp ikon eşler.
 */
export interface RouteStep {
  maneuver: {
    type: string;
    modifier?: string;
    /** Manevranın gerçekleştiği nokta. */
    location: Coords;
  };
  /** Adımın üzerinde ilerlenen yol/sokak adı. `""` olabilir. */
  name: string;
  /** Yol numarası (OSRM `ref`): `"O-4"`, `"D100"`. Yoksa tanımsız. */
  ref?: string;
  /** Bu adımın uzunluğu, metre. */
  distanceMeters: number;
  /** Bu adımın süresi, saniye. */
  durationSeconds: number;
}

/**
 * Rota koridorunda bulunan bir istasyon (Spec 1 — akıllı sürüm).
 *
 * `progressMeters` yol boyunca sıralama için. `perpendicularMeters` kuş uçuşu
 * dik mesafe (aday geçidi). `detour` bu istasyona uğrayıp rotaya dönmenin
 * yolculuğa kattığı GERÇEK ek (OSRM `/table`'dan; erişilemezse `approximate`
 * kaba tahmin). `connectorMatch` seçili araca soket uyumu.
 */
export interface RouteStation {
  station: Station;
  /** Rota başından bu noktaya kadar (kümülatif kuş uçuşu) mesafe, metre. */
  progressMeters: number;
  /** İstasyonun rotaya dik (kuş uçuşu) en kısa mesafesi, metre. */
  perpendicularMeters: number;
  /** Bu istasyona uğrayıp rotaya dönmenin yolculuğa kattığı ek (gidiş-dönüş). */
  detour: {
    addedSeconds: number;
    addedMeters: number;
    /** true = kaba tahmin (2×dik); false = OSRM `/table`'dan ölçüldü. */
    approximate: boolean;
  };
  /** Seçili araca göre soket uyumu. Araç yoksa `'unknown'`. */
  connectorMatch: 'match' | 'mismatch' | 'unknown';
}

/**
 * "1 sa 12 dk" / "45 dk"
 *
 * Mesafe biçimlemesi burada DEĞİL: `formatDistance` genel bir yardımcı ve
 * `@/utils/geo` içinde tek kopya hâlinde duruyor. Süre ise yalnızca rotada
 * kullanıldığı için burada.
 */
export function formatDuration(seconds: number): string {
  const toplamDakika = Math.max(1, Math.round(seconds / 60));
  const saat = Math.floor(toplamDakika / 60);
  const dakika = toplamDakika % 60;
  if (saat === 0) return `${dakika} dk`;
  return dakika === 0 ? `${saat} sa` : `${saat} sa ${dakika} dk`;
}

/** "+4,2 km · +6 dk sapma" — `approximate` ise "~" öneki. */
export function formatDetourLabel(detour: RouteStation['detour']): string {
  const dk = Math.max(1, Math.round(detour.addedSeconds / 60));
  const on = detour.approximate ? '~' : '';
  return `${on}+${formatDistance(detour.addedMeters)} · +${dk} dk sapma`;
}

/** Rota istasyon listesi sıralama karşılaştırıcısı. */
export function compareRouteStations(
  a: RouteStation,
  b: RouteStation,
  sort: 'progress' | 'detour' | 'power',
): number {
  if (sort === 'progress') return a.progressMeters - b.progressMeters;
  if (sort === 'detour') return a.detour.addedSeconds - b.detour.addedSeconds;
  // power: bilinmeyen güç hangi yönde olursa olsun sona
  const ag = a.station.maxPowerKw;
  const bg = b.station.maxPowerKw;
  if (ag === null && bg === null) return 0;
  if (ag === null) return 1;
  if (bg === null) return -1;
  return bg - ag;
}
