import type { Route, RouteStep } from '@/types';

/**
 * Ana yol önceliği (2026-10-16, kullanıcı: "1. öncelik anayollar, arayollar değil").
 *
 * OSRM varsayılan araba profiliyle YALNIZCA süreye bakıyor: yoğun mahallede
 * sokaklardan (25 km/s) geçen kısa rota, ana caddeden (ışıklar, dönüş cezaları)
 * geçenden birkaç saniye hızlı çıkabiliyor ve "en hızlı" diye seçiliyordu.
 *
 * Yol sınıfı OSRM'den doğrudan gelmiyor ama profilin hızından çıkarılabiliyor:
 * konut/servis yolları 25 km/s, üçüncül 40, ikincil 55, birincil 65, trunk 85.
 * `annotations=speed` ile ölçülen gerçek sınıfa karşı, adımların ORTALAMA hızı
 * (`steps` zaten elimizde, ek veri çekmeden) rota uzunluğunun ~%0,8'i kadar
 * şaşıyor (150 rastgele Serdivan–Adapazarı rotası, 263 rota; medyan %0,1).
 * Yol ADINDAN ("Sokak") çıkarmak %15 şaşıyordu — kullanılmıyor.
 *
 * Saf: ağ yok. `computeRoutes` her rota için `arayolMetre` hesaplar, sıralamadan
 * sonra `anaYolIndeksi` ile varsayılan seçimi belirler. Ayrıntı ve ölçümler:
 * `kararlar.md` → "2026-10-16 — Ana yol önceliği".
 */

/** Adımın ortalama hızı bunun ALTINDAYSA (km/s) arayol: konut/servis sınıfı (25 km/s). */
export const ARAYOL_HIZ_ESIGI_KMH = 30;
/**
 * Ana yol rotası, en hızlıdan en çok bu kadar kat uzun sürebilir. Örneklemde
 * seçilen alternatifler medyan ×1,09, en fazla ×1,32 sürdü; sınır nadiren bağlar.
 */
export const ANA_YOL_AZAMI_SURE_CARPANI = 1.4;
/**
 * …ve en çok bu kat uzun olabilir. Önceden 2,5 idi: 2,6 km'lik bir yolculuk için
 * 5,3 km'lik (×2,06) "ana yol" dolambacı varsayılan seçildi ve kullanıcı bunu
 * saçma buldu (2026-10-16). 1,6'ya çekildi.
 */
export const ANA_YOL_AZAMI_MESAFE_CARPANI = 1.6;
/**
 * …ve en çok bu kadar (m) ek yol katabilir: oran küçük bir rotada makul, uzun
 * bir rotada kilometrelerce dolambaca dönüşebilir. Örneklemde (150 rota) bu iki
 * sınırla 11 alternatif seçildi, en fazla ×1,41 ve +1,8 km.
 */
export const ANA_YOL_AZAMI_EK_MESAFE_M = 2000;
/** Değiştirmeye değmesi için arayolda en az bu kadar (m) kazanç… */
export const ANA_YOL_EN_AZ_KAZANC_M = 250;
/** …ve en hızlı rotanın kendi arayolunun en az bu oranı. */
export const ANA_YOL_EN_AZ_KAZANC_ORANI = 0.3;

/**
 * Adımları arayol sayılanların toplam uzunluğu, metre. 0 m'lik adımlar (varış,
 * ara durak `arrive`/`depart`) atlanır; süresi 0 olan adım "sonsuz hızlı"
 * sayılır, yani arayol değil (geometri kusuru sayıyı şişirmesin).
 */
export function arayolMetresi(
  steps: readonly Pick<RouteStep, 'distanceMeters' | 'durationSeconds'>[],
): number {
  let toplam = 0;
  for (const adim of steps) {
    if (adim.distanceMeters <= 0) continue;
    const kmh = (adim.distanceMeters / Math.max(adim.durationSeconds, 0.1)) * 3.6;
    if (kmh <= ARAYOL_HIZ_ESIGI_KMH) toplam += adim.distanceMeters;
  }
  return toplam;
}

type Aday = Pick<Route, 'durationSeconds' | 'distanceMeters' | 'arayolMetre'>;

/**
 * Varsayılan seçilecek rotanın indeksi. `rotalar` SÜREYE göre sıralı (0 = en
 * hızlı). `0` dönerse en hızlı rota kalır.
 *
 * Aday: süre ve mesafe sınırları içindeki alternatifler. Aralarından arayolu
 * EN AZ olan seçilir, ama yalnızca en hızlıya göre kazanç anlamlıysa
 * (`ANA_YOL_EN_AZ_KAZANC_*`); küçük farklar için kullanıcının alıştığı en hızlı
 * rota bozulmaz. Arayol bilgisi eksik rota hiç aday olmaz.
 */
export function anaYolIndeksi(rotalar: readonly Aday[]): number {
  const hizli = rotalar[0];
  if (!hizli || rotalar.length < 2 || hizli.arayolMetre === undefined) return 0;

  let en = 0;
  let enArayol = hizli.arayolMetre;
  for (let i = 1; i < rotalar.length; i += 1) {
    const r = rotalar[i];
    if (r.arayolMetre === undefined) continue;
    if (r.durationSeconds > hizli.durationSeconds * ANA_YOL_AZAMI_SURE_CARPANI) continue;
    if (r.distanceMeters > hizli.distanceMeters * ANA_YOL_AZAMI_MESAFE_CARPANI) continue;
    if (r.distanceMeters - hizli.distanceMeters > ANA_YOL_AZAMI_EK_MESAFE_M) continue;
    if (r.arayolMetre < enArayol) {
      en = i;
      enArayol = r.arayolMetre;
    }
  }

  const kazanc = hizli.arayolMetre - enArayol;
  const esik = Math.max(ANA_YOL_EN_AZ_KAZANC_M, ANA_YOL_EN_AZ_KAZANC_ORANI * hizli.arayolMetre);
  return en > 0 && kazanc >= esik ? en : 0;
}
