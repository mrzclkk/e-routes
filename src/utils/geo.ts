import type { Coords } from '@/types';

/**
 * Coğrafi yardımcılar — arayüz tarafında mesafe gösterimi ve sıralama için.
 *
 * Faz 5'te istasyonları "mesafeye göre" sıralamak gerekti; servis katmanı
 * mesafe döndürmüyor (sağlayıcılar da güvenilir vermiyor), o yüzden iki nokta
 * arasını burada hesaplıyoruz. Faz 8'de rotaya olan uzaklık gerektiğinde bu
 * fonksiyon oradaki hesabın da temeli olabilir.
 */

/** Dünya'nın ortalama yarıçapı, metre. */
const DUNYA_YARICAPI_M = 6_371_000;

const radyan = (derece: number) => (derece * Math.PI) / 180;

/**
 * İki koordinat arasındaki kuş uçuşu mesafe, metre.
 *
 * Haversine formülü: küre üzerindeki iki nokta arasındaki en kısa yayı verir.
 * Yol mesafesi DEĞİLDİR — gerçek sürüş mesafesi her zaman bundan uzundur.
 * Liste sıralaması ve "ne kadar yakın" hissi için yeterli; rota hesabı
 * gerektiğinde (Faz 7) Directions API kullanılacak.
 */
export function distanceMeters(a: Coords, b: Coords): number {
  const enlemFarki = radyan(b.latitude - a.latitude);
  const boylamFarki = radyan(b.longitude - a.longitude);

  const h =
    Math.sin(enlemFarki / 2) ** 2 +
    Math.cos(radyan(a.latitude)) * Math.cos(radyan(b.latitude)) * Math.sin(boylamFarki / 2) ** 2;

  return 2 * DUNYA_YARICAPI_M * Math.asin(Math.sqrt(h));
}

/**
 * Mesafeyi Türkçe biçimde yazar: `"850 m"`, `"4,2 km"`, `"12 km"`.
 *
 * Ondalık ayırıcı virgül (Türkçe yazım). 10 km'den sonra ondalık göstermiyoruz:
 * "12,4 km" ile "12 km" arasındaki fark kullanıcının kararını değiştirmiyor,
 * ama listede daha çok rakam demek.
 */
export function formatDistance(metre: number): string {
  if (metre < 1000) return `${Math.round(metre)} m`;

  const km = metre / 1000;
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
}
