import type { Coords } from '@/types/location';
import type { Station } from '@/types/station';

/**
 * Bir rota alternatifi.
 *
 * Google'ın yanıt şekli doğrudan sızdırılmıyor: `duration` orada `"1234s"`
 * gibi bir metin, `polyline` ise sıkıştırılmış tek satır. İkisi de sınırda
 * kullanılabilir hâle çevriliyor.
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
}

/**
 * Rota koridorunda bulunan bir istasyon.
 *
 * Ham `Station`'a iki alan ekliyor: rotaya ne kadar sapmak gerektiği ve
 * yolun neresinde olduğu. İkisi de listeyi anlamlı sıralamak için gerekli —
 * kullanıcı istasyonları yol boyunca karşılaşacağı sırayla görmeli, kuş
 * uçuşu yakınlığa göre değil.
 */
export interface RouteStation {
  station: Station;
  /** İstasyonun rotaya en kısa mesafesi, metre. */
  detourMeters: number;
  /** Rota başlangıcından itibaren kaçıncı metrede olduğu. Sıralama için. */
  progressMeters: number;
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
