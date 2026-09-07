import { collection, getDocs } from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import type { Station } from '@/types';

/** Firestore koleksiyon adı — `scripts/seedOperatorPrices.ts` ile aynı olmalı. */
export const OPERATOR_PRICES_COLLECTION = 'operatorPrices';

/**
 * Bir operatörün ilan ettiği tarife.
 *
 * NEDEN İSTASYON BAŞINA DEĞİL: ne TomTom ne OCM istasyon başına fiyat
 * veriyor (`price` alanı TomTom'da her zaman null). Fiyatı operatörler
 * yayımlıyor ve genelde tek tek istasyona göre değil, GÜÇ TİPİNE göre
 * (AC / DC / HPC) belirliyorlar. Bu yüzden model "operatör + tip".
 *
 * NEDEN YAKLAŞIK: ZES kendi fiyat sayfasında açıkça "Fiyatlar lokasyon bazlı
 * değişebilir, güncel fiyatı uygulamamızdan görün" diyor. Yani ilan edilen
 * tarife, o istasyonda ödenecek kesin tutar DEĞİL. Arayüz bunu asla kesin
 * fiyat gibi göstermemeli -- `checkedAt` ile birlikte, yaklaşık olarak.
 */
export interface OperatorPrice {
  /** Görünen operatör adı. */
  operator: string;
  /**
   * İstasyon verisindeki yazım varyasyonları ("Zes", "ZES A.Ş." ...).
   * Eşleştirme bunlar üzerinden yapılıyor.
   */
  aliases: string[];
  acPricePerKwh: number | null;
  dcPricePerKwh: number | null;
  /** Yüksek güçlü DC ayrı tarifedeyse; yoksa DC fiyatı kullanılıyor. */
  hpcPricePerKwh: number | null;
  currency: string;
  /** Fiyatın alındığı sayfa — kullanıcı doğrulayabilsin, biz de tazeleyebilelim. */
  sourceUrl: string;
  /** Bu tarifenin siteden okunduğu gün (ISO, 'YYYY-MM-DD'). */
  checkedAt: string;
}

/** HPC eşiği — MapScreen'deki filtre eşiğiyle aynı tutulmalı. */
export const HPC_ESIK_KW = 150;

export async function fetchOperatorPrices(): Promise<OperatorPrice[]> {
  const snapshot = await getDocs(collection(getDb(), OPERATOR_PRICES_COLLECTION));
  const liste: OperatorPrice[] = [];
  for (const belge of snapshot.docs) {
    const kayit = gecerliTarife(belge.data());
    if (kayit) liste.push(kayit);
  }
  return liste;
}

function gecerliTarife(data: unknown): OperatorPrice | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (typeof d.operator !== 'string' || d.operator.trim() === '') return null;

  const sayiVeyaNull = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;

  const ac = sayiVeyaNull(d.acPricePerKwh);
  const dc = sayiVeyaNull(d.dcPricePerKwh);
  const hpc = sayiVeyaNull(d.hpcPricePerKwh);
  // Üç tarifenin de boş olduğu bir kayıt hiçbir şey söylemiyor.
  if (ac === null && dc === null && hpc === null) return null;

  return {
    operator: d.operator.trim(),
    aliases: Array.isArray(d.aliases)
      ? d.aliases.filter((a): a is string => typeof a === 'string')
      : [],
    acPricePerKwh: ac,
    dcPricePerKwh: dc,
    hpcPricePerKwh: hpc,
    currency: typeof d.currency === 'string' && d.currency ? d.currency : 'TRY',
    sourceUrl: typeof d.sourceUrl === 'string' ? d.sourceUrl : '',
    checkedAt: typeof d.checkedAt === 'string' ? d.checkedAt : '',
  };
}

/** Eşleştirme için sadeleştirme: büyük/küçük harf, boşluk ve nokta farkları. */
function anahtar(ad: string): string {
  return ad.toLocaleLowerCase('tr').replace(/[\s.]+/g, '');
}

export interface StationPrice {
  pricePerKwh: number;
  currency: string;
  /** Hangi tarifeden geldi — arayüz "DC tarifesi" diye yazabilsin. */
  tier: 'AC' | 'DC' | 'HPC';
  operator: string;
  sourceUrl: string;
  checkedAt: string;
}

/**
 * İstasyona uyan tarife. Bulunamazsa `null` — operatörü bilinmeyen
 * istasyonlar (veri setinin ~%30'u) ve tablosu olmayan operatörler için
 * fiyat GÖSTERİLMİYOR; uydurmaktansa "bilinmiyor" demek doğru.
 */
export function priceForStation(
  station: Station,
  tarifeler: readonly OperatorPrice[],
): StationPrice | null {
  if (!station.operator) return null;
  const ara = anahtar(station.operator);

  const tarife = tarifeler.find(
    (t) => anahtar(t.operator) === ara || t.aliases.some((a) => anahtar(a) === ara),
  );
  if (!tarife) return null;

  if (station.currentType === 'ac') {
    return tarife.acPricePerKwh === null
      ? null
      : { ...ortak(tarife), pricePerKwh: tarife.acPricePerKwh, tier: 'AC' };
  }

  // DC: güç eşiği aşılıyorsa ve ayrı bir HPC tarifesi varsa onu kullan.
  const hpcMi = (station.maxPowerKw ?? 0) >= HPC_ESIK_KW;
  if (hpcMi && tarife.hpcPricePerKwh !== null) {
    return { ...ortak(tarife), pricePerKwh: tarife.hpcPricePerKwh, tier: 'HPC' };
  }
  return tarife.dcPricePerKwh === null
    ? null
    : { ...ortak(tarife), pricePerKwh: tarife.dcPricePerKwh, tier: 'DC' };
}

function ortak(t: OperatorPrice) {
  return {
    currency: t.currency,
    operator: t.operator,
    sourceUrl: t.sourceUrl,
    checkedAt: t.checkedAt,
  };
}
