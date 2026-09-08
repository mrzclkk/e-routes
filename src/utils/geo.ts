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

  return 2 * DUNYA_YARICAPI_M * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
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

/**
 * Bir noktanın, iki nokta arasındaki DOĞRU PARÇASINA olan en kısa mesafesi.
 *
 * Neden sadece köşe noktalara bakmıyoruz: Google'ın rota geometrisinde ardışık
 * noktalar arası mesafe otoyolun düz kesimlerinde 2 km'ye kadar çıkabiliyor
 * (Serdivan–Kadıköy rotasında ölçülen en büyük atlama 1952 m). Yalnızca
 * köşeleri kontrol etseydik, o düz kesimin tam ortasındaki bir istasyon
 * "rotaya 1 km uzakta" yerine "rotaya 1 km uzakta ama en yakın köşe 900 m
 * ötede" diye hesaplanır ve eşiğin dışında kalabilirdi.
 *
 * Hesap düzlemde yapılıyor: enlem/boylam, referans noktaya göre metreye
 * çevriliyor (equirectangular yaklaşımı). Birkaç kilometrelik mesafelerde ve
 * Türkiye enlemlerinde hata santimetre mertebesinde — küresel formülün
 * karmaşıklığına değmiyor.
 */
export function distanceToSegmentMeters(point: Coords, a: Coords, b: Coords): number {
  return projectToSegment(point, a, b).distance;
}

function projectToSegment(
  point: Coords,
  a: Coords,
  b: Coords,
): { distance: number; fraction: number } {
  // Referans olarak segmentin başlangıcını alıp yerel düzleme geçiyoruz.
  const cosLat = Math.cos(radyan(a.latitude));
  const toXY = (c: Coords) => ({
    x: radyan(c.longitude - a.longitude) * cosLat * DUNYA_YARICAPI_M,
    y: radyan(c.latitude - a.latitude) * DUNYA_YARICAPI_M,
  });

  const p = toXY(point);
  const q = toXY(b);

  // Segmentin uzunluğunun karesi. Sıfırsa iki uç aynı nokta demek.
  const uzunlukKare = q.x * q.x + q.y * q.y;
  if (uzunlukKare === 0) return { distance: Math.hypot(p.x, p.y), fraction: 0 };

  // Noktanın segment üzerindeki izdüşümünün oranı. [0,1] dışına taşarsa
  // en yakın nokta segmentin ucudur, o yüzden sıkıştırıyoruz.
  const t = Math.max(0, Math.min(1, (p.x * q.x + p.y * q.y) / uzunlukKare));
  return { distance: Math.hypot(p.x - t * q.x, p.y - t * q.y), fraction: t };
}

/** En yakın segment üzerindeki ilerleme; seyrek köşeler sıralamayı bozmaz. */
export function progressAlongPolyline(
  point: Coords,
  points: Coords[],
  cumulative: number[],
): number {
  let nearest = Infinity;
  let progress = 0;
  for (let i = 1; i < points.length; i += 1) {
    const projected = projectToSegment(point, points[i - 1], points[i]);
    if (projected.distance < nearest) {
      nearest = projected.distance;
      progress = cumulative[i - 1] + projected.fraction * (cumulative[i] - cumulative[i - 1]);
    }
  }
  return progress;
}

/**
 * Bir noktanın bütün bir polyline'a (rota) en kısa mesafesi, metre.
 *
 * Tüm segmentleri gezip en küçüğünü döndürüyor. Rota 1000+ noktalı olabiliyor;
 * çağıran taraf bunu her istasyon için çağırdığından maliyet
 * `istasyon sayısı × segment sayısı`. 200 istasyon × 1000 segment = 200 bin
 * basit aritmetik işlem — telefonda milisaniyeler sürüyor, erken optimizasyona
 * gerek yok.
 */
export function distanceToPolylineMeters(point: Coords, polyline: Coords[]): number {
  if (polyline.length === 0) return Number.POSITIVE_INFINITY;
  if (polyline.length === 1) return distanceMeters(point, polyline[0]);

  let enKisa = Number.POSITIVE_INFINITY;
  for (let i = 1; i < polyline.length; i += 1) {
    const mesafe = distanceToSegmentMeters(point, polyline[i - 1], polyline[i]);
    if (mesafe < enKisa) enKisa = mesafe;
    // Sıfıra çok yaklaştıysak daha iyisi olamaz; erken çıkıyoruz.
    if (enKisa < 1) break;
  }
  return enKisa;
}

/** Polyline köşelerinin kümülatif kuş uçuşu mesafeleri. İlk eleman 0. */
export function cumulativeAlong(polyline: Coords[]): number[] {
  const out: number[] = [0];
  for (let i = 1; i < polyline.length; i += 1) {
    out.push(out[i - 1] + distanceMeters(polyline[i - 1], polyline[i]));
  }
  return out;
}

/**
 * Bir noktayı polyline'a projekte eder: rotaya dik en kısa mesafe, rota
 * başından itibaren ilerleme ve rota üzerindeki en yakın nokta — TEK geçişte.
 *
 * `distanceToPolylineMeters` + `progressAlongPolyline` ayrı iki geçiş; rota
 * üzerindeki istasyon araması (Spec 1) her istasyon için ikisini de istiyor.
 */
export function projectOntoPolyline(
  point: Coords,
  polyline: Coords[],
  cumulative: number[] = cumulativeAlong(polyline),
): { progressMeters: number; perpendicularMeters: number; snapped: Coords } {
  if (polyline.length === 0) {
    return { progressMeters: 0, perpendicularMeters: Number.POSITIVE_INFINITY, snapped: point };
  }
  if (polyline.length === 1) {
    return {
      progressMeters: 0,
      perpendicularMeters: distanceMeters(point, polyline[0]),
      snapped: polyline[0],
    };
  }

  let nearest = Number.POSITIVE_INFINITY;
  let progressMeters = 0;
  let snapped = polyline[0];
  for (let i = 1; i < polyline.length; i += 1) {
    const a = polyline[i - 1];
    const b = polyline[i];
    const { distance, fraction } = projectToSegment(point, a, b);
    if (distance < nearest) {
      nearest = distance;
      progressMeters = cumulative[i - 1] + fraction * (cumulative[i] - cumulative[i - 1]);
      snapped = {
        latitude: a.latitude + fraction * (b.latitude - a.latitude),
        longitude: a.longitude + fraction * (b.longitude - a.longitude),
      };
    }
  }
  return { progressMeters, perpendicularMeters: nearest, snapped };
}
