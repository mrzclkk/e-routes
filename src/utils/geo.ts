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
 * `a`'dan `b`'ye başlangıç yönü (azimut), derece: 0 = kuzey, 90 = doğu,
 * saat yönünde, [0, 360). Haritanın "yukarı"sı bu yöne çevrilince `b` ekranın
 * üstünde kalır. Kısa mesafelerde (yüzlerce metre) küre eğriliği önemsiz.
 */
export function bearingDegrees(a: Coords, b: Coords): number {
  const e1 = radyan(a.latitude);
  const e2 = radyan(b.latitude);
  const dB = radyan(b.longitude - a.longitude);
  const y = Math.sin(dB) * Math.cos(e2);
  const x = Math.cos(e1) * Math.sin(e2) - Math.sin(e1) * Math.cos(e2) * Math.cos(dB);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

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

/**
 * Bir derece enlem, metre. Boylamda bu değer `cos(enlem)` ile çarpılır.
 *
 * `MapScreen.tsx`, `chargingStations.ts` (111_000) ve `regionSearch.ts`
 * (`KM_PER_DEGREE_LAT`) kendi kopyalarını tutuyor — bu, `src/utils/geo.ts`
 * paylaşılan coğrafya modülü olduğu için export edilen tek "gerçek" sürüm;
 * onları buna taşımak ayrı bir temizlik işi (kapsam dışı, bkz. kararlar.md).
 */
export const METRE_BASINA_DERECE = 111_320;

/**
 * Bir polyline'ı en fazla `hedef` noktaya seyreltir (eşit ARALIKLI indeksler;
 * ilk ve son köşe her zaman kalır). Zaten `hedef`ten kısaysa değişmeden döner.
 *
 * Rota-üstü istasyon taramasında (Spec 1) her istasyon için TÜM segmentler
 * geziliyor (`projectOntoPolyline`); OSRM `overview=full` geometrisi
 * şehirlerarası bir rotada 10.000-40.000 nokta olabiliyor, bu da istasyon
 * sayısıyla çarpılınca telefonda saniyelerce JS thread'i kilitliyor
 * (`docs/perf-rota-olusturma-2026-09-09.md`). Seyreltilmiş kopya SADECE bu
 * tarama için kullanılmalı — rotanın çizimi ve OSRM `/table` sorguları tam
 * çözünürlükle kalmalı. Index bazlı seyreltme, orijinal geometrinin kendi
 * nokta yoğunluğunu (virajda sık, düzde seyrek) oranla koruyor; yine de kısa
 * mesafeli sapma hesabı için kabul edilebilir bir yaklaşıklık — santimetre
 * hassasiyeti gerekmiyor.
 */
export function decimatePolyline(points: Coords[], hedef: number): Coords[] {
  if (points.length <= hedef || hedef < 2) return points;
  return decimateIndices(points.length, hedef).map((i) => points[i]);
}

/**
 * `decimatePolyline`'ın tuttuğu köşelerin ÖZGÜN dizideki indeksleri.
 *
 * Seyreltilmiş kopyanın kümülatif mesafesini özgün rotanınkinden okumak için:
 * seyreltme virajları kestiği için kopyanın kendi uzunluğu daha kısa çıkıyor
 * ve fark yol boyunca birikiyor (480 km'lik virajlı rotada ~10 km ölçüldü).
 * İlerlemeyi özgün rotanın metresiyle ifade etmek isteyen çağıran,
 * `indeksler.map((i) => cumulative[i])` kullanır.
 */
export function decimateIndices(length: number, hedef: number): number[] {
  if (length <= hedef || hedef < 2) return Array.from({ length }, (_, i) => i);
  const adim = (length - 1) / (hedef - 1);
  return Array.from({ length: hedef }, (_, i) => Math.round(i * adim));
}

/** Enlem/boylam sınır kutusu. */
export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

/**
 * Bir polyline'ın sınır kutusu, `payMetre` kadar her yöne genişletilmiş.
 *
 * Rota-üstü istasyon taramasında pahalı `projectOntoPolyline` çağrısından
 * ÖNCE ucuz bir ön-eleme için: kutunun dışındaki istasyon, hangi eşiği
 * kullanırsak kullanalım rotaya `payMetre`'den daha yakın olamaz. Pay,
 * çağıranın kullandığı gerçek eşikten (`perpGate`) küçük OLMAMALI, yoksa
 * sınırdaki gerçek adaylar yanlışlıkla elenir.
 */
export function boundingBox(points: Coords[], payMetre: number): BoundingBox {
  let minLat = Number.POSITIVE_INFINITY;
  let maxLat = Number.NEGATIVE_INFINITY;
  let minLon = Number.POSITIVE_INFINITY;
  let maxLon = Number.NEGATIVE_INFINITY;
  for (const p of points) {
    if (p.latitude < minLat) minLat = p.latitude;
    if (p.latitude > maxLat) maxLat = p.latitude;
    if (p.longitude < minLon) minLon = p.longitude;
    if (p.longitude > maxLon) maxLon = p.longitude;
  }
  const latPay = payMetre / METRE_BASINA_DERECE;
  const ortaLat = (minLat + maxLat) / 2;
  // Boylam derecesi enlemde daralıyor (bkz. MapScreen.tsx'teki aynı düzeltme);
  // taban, kutup yakınında sıfıra bölmeyi engelliyor (Türkiye'de hiç devreye
  // girmez, yalnızca savunma).
  const lonPay = payMetre / (METRE_BASINA_DERECE * Math.max(0.1, Math.cos(radyan(ortaLat))));
  return {
    minLat: minLat - latPay,
    maxLat: maxLat + latPay,
    minLon: minLon - lonPay,
    maxLon: maxLon + lonPay,
  };
}

/** Bir nokta sınır kutusunun içinde mi (kenarlar dahil)? */
export function withinBoundingBox(point: Coords, box: BoundingBox): boolean {
  return (
    point.latitude >= box.minLat &&
    point.latitude <= box.maxLat &&
    point.longitude >= box.minLon &&
    point.longitude <= box.maxLon
  );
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

/**
 * En yakın segmentten bu kadar (m) uzak segmentler de "aday" sayılır. Gidiş ve
 * dönüş bacağı AYNI yolu kullanınca (çıkmaz yan yoldaki durak, kendini kesen
 * rota) iki aday da aynı noktaya ~0-1 m (geometri yuvarlaması) uzaklıkta olur;
 * pay bunları aynı sayıp aralarından ilerleme ipucuna göre seçmek için. Büyük
 * tutulmaz: köşede, geride kalan segmentin ucu da aday olup ilerlemeyi pay
 * kadar geri çekebilir.
 */
export const PROJEKSIYON_ADAY_PAYI_M = 5;
/** İpucunun bu kadar (m) gerisindeki aday "geriye gitmek" sayılıp ağır cezalanır. */
const PROJEKSIYON_GERI_ESIGI_M = 60;

/**
 * `projectOntoPolyline` + İLERLEME İPUCU: rota üzerinde SON bilinen ilerleme.
 *
 * `projectOntoPolyline` hafızasızdır, "en yakın segment"i seçer. Rota aynı yolu
 * iki kez kullandığında (çıkmaz yan yoldaki ara durak: girip AYNI yoldan çıkış;
 * kendi üstünden geçen rota) bir konum iki ilerlemeye de uyar ve ilerleme dönüşte
 * gidiş bacağına, ya da tersine, sıçrayabilir — sürüş ekranı durağa son ~100 m'de
 * yanlış manevrayı gösterirdi.
 *
 * Burada en yakından `PROJEKSIYON_ADAY_PAYI_M` içindeki bütün segmentler aday olur;
 * aralarından ipucuna EN YAKIN olan seçilir, geride kalanlar iki kat ağır
 * cezalanır (eşitlikte ileri gider: uçtan dönen sürücü dönüş bacağına geçer;
 * geçişte en fazla ~3 × "uca kalan mesafe" gecikir). İpucu yalnızca aday arasında
 * eşitliği bozar, geometriyi ezmez: konum gerçekten tek bir yere yakınsa
 * (ışınlanma, yeniden hesap, tünel çıkışı) ipucu ne olursa olsun orası seçilir.
 *
 * `perpendicularMeters` aday payı DEĞİL gerçek en yakın mesafe: rotadan çıkma
 * kararı (`isOffRoute`) ipucundan etkilenmesin.
 */
export function projectOntoPolylineNear(
  point: Coords,
  polyline: Coords[],
  cumulative: number[] = cumulativeAlong(polyline),
  hintMeters: number | null = null,
): { progressMeters: number; perpendicularMeters: number; snapped: Coords } {
  if (hintMeters === null || polyline.length < 2) {
    return projectOntoPolyline(point, polyline, cumulative);
  }

  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 1; i < polyline.length; i += 1) {
    const { distance } = projectToSegment(point, polyline[i - 1], polyline[i]);
    if (distance < nearest) nearest = distance;
  }

  const sinir = nearest + PROJEKSIYON_ADAY_PAYI_M;
  let enIyiMaliyet = Number.POSITIVE_INFINITY;
  let progressMeters = 0;
  let snapped = polyline[0];
  for (let i = 1; i < polyline.length; i += 1) {
    const a = polyline[i - 1];
    const b = polyline[i];
    const { distance, fraction } = projectToSegment(point, a, b);
    if (distance > sinir) continue;
    const progress = cumulative[i - 1] + fraction * (cumulative[i] - cumulative[i - 1]);
    const fark = progress - hintMeters;
    const maliyet =
      fark >= 0
        ? fark
        : 2 * -fark + (-fark > PROJEKSIYON_GERI_ESIGI_M ? Number.MAX_SAFE_INTEGER : 0);
    if (maliyet < enIyiMaliyet) {
      enIyiMaliyet = maliyet;
      progressMeters = progress;
      snapped = {
        latitude: a.latitude + fraction * (b.latitude - a.latitude),
        longitude: a.longitude + fraction * (b.longitude - a.longitude),
      };
    }
  }
  return { progressMeters, perpendicularMeters: nearest, snapped };
}

/**
 * Koridor taraması için hızlı izdüşümcü (performans, 2026-09-30). Rota
 * segmentleri `padMeters` payıyla bir enlem/boylam ızgarasına yerleştirilir;
 * bir nokta yalnız kendi hücresindeki segmentlere izdüşürülür. Eskiden rota
 * kutusundaki her istasyon TÜM segmentlere izdüşürülüyordu (İstanbul çıkışlı
 * rotada ~1 milyon izdüşüm — telefonda sürüş açılışında ~540 ms donma).
 *
 * Sonuç, `perpendicularMeters <= padMeters` olan her nokta için
 * `projectOntoPolyline` ile BİREBİR aynı: koridor içindeki bir noktanın en
 * yakın segmenti ona en fazla `padMeters` uzaktadır, yani paylı kutusu noktayı
 * içerir ve aynı hücrededir; adaylar segment sırasıyla tarandığı için eşitlikte
 * de aynı segment seçilir. Koridor dışı noktada `null` ya da pay üstü bir
 * mesafe döner — çağıran zaten `padMeters` ile eliyor.
 */
export function koridorIzdusumcusu(
  polyline: Coords[],
  cumulative: number[],
  padMeters: number,
): (point: Coords) => { progressMeters: number; perpendicularMeters: number } | null {
  const METRE_DERECE = 111_320;
  // Hücre ~2 × pay: bir segment birkaç hücreye düşer, nokta başına aday az kalır.
  const hucre = Math.max((2 * padMeters) / METRE_DERECE, 0.005);
  const izgara = new Map<string, number[]>();
  for (let i = 1; i < polyline.length; i += 1) {
    const a = polyline[i - 1];
    const b = polyline[i];
    const padLat = padMeters / METRE_DERECE;
    // Boylamda pay enleme göre genişler; iki ucun kuzeydekini alırız (daha geniş).
    const cosMin = Math.cos(radyan(Math.max(Math.abs(a.latitude), Math.abs(b.latitude))));
    const padLon = padMeters / (METRE_DERECE * Math.max(cosMin, 1e-6));
    const y0 = Math.floor((Math.min(a.latitude, b.latitude) - padLat) / hucre);
    const y1 = Math.floor((Math.max(a.latitude, b.latitude) + padLat) / hucre);
    const x0 = Math.floor((Math.min(a.longitude, b.longitude) - padLon) / hucre);
    const x1 = Math.floor((Math.max(a.longitude, b.longitude) + padLon) / hucre);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const anahtar = `${y}:${x}`;
        const liste = izgara.get(anahtar);
        if (liste) liste.push(i);
        else izgara.set(anahtar, [i]);
      }
    }
  }
  return (point) => {
    const adaylar = izgara.get(
      `${Math.floor(point.latitude / hucre)}:${Math.floor(point.longitude / hucre)}`,
    );
    if (!adaylar) return null;
    let nearest = Number.POSITIVE_INFINITY;
    let progressMeters = 0;
    for (const i of adaylar) {
      const { distance, fraction } = projectToSegment(point, polyline[i - 1], polyline[i]);
      if (distance < nearest) {
        nearest = distance;
        progressMeters = cumulative[i - 1] + fraction * (cumulative[i] - cumulative[i - 1]);
      }
    }
    return { progressMeters, perpendicularMeters: nearest };
  };
}
