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
  /** Yanıttaki sıraya göre üretiliyor: en hızlı alternatif `route-0`. */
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

/** "84 km" / "850 m" */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  // 10 km'nin altında ondalık gösteriyoruz: 8,4 km ile 8 km arasındaki fark
  // kısa mesafede hissediliyor, 84 km ile 84,3 km arasındaki fark ise değil.
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1).replace('.', ',')} km` : `${Math.round(km)} km`;
}

/** "1 sa 12 dk" / "45 dk" */
export function formatDuration(seconds: number): string {
  const toplamDakika = Math.max(1, Math.round(seconds / 60));
  const saat = Math.floor(toplamDakika / 60);
  const dakika = toplamDakika % 60;
  if (saat === 0) return `${dakika} dk`;
  return dakika === 0 ? `${saat} sa` : `${saat} sa ${dakika} dk`;
}
