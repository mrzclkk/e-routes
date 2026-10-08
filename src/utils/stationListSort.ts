import type { Coords, SortPreference, Station } from '@/types';
import { distanceMeters } from '@/utils/geo';
import { normalizeSearch } from '@/utils/text';

export type Siralama = { anahtar: SortPreference; yon: 'asc' | 'desc' };

/** Listede bir satır: istasyon + kullanıcıya uzaklığı (konum yoksa `null`). */
export type MesafeliIstasyon = { station: Station; distanceM: number | null };

/** "9,99 TL/kWh" → 9.99. Fiyat yoksa ya da sayı içermiyorsa `null`. */
export function fiyatDegeri(price: string | null): number | null {
  if (!price) return null;
  const eslesme = price.replace(',', '.').match(/\d+(\.\d+)?/);
  return eslesme ? Number(eslesme[0]) : null;
}

/**
 * Operatör tarifesini kısa metne çevirir: `14,98` → `"≈ 14,98 ₺/kWh"`. İstasyon
 * detayındaki "Fiyat" satırıyla aynı biçim (orada `toLocaleString('tr')`, burada
 * yerel ayar kütüphanesine bağlı olmayan eşdeğeri). "≈": tarife operatörün ilan
 * ettiği değer, o istasyonda ödenecek kesin tutar değil (`operatorPrices`).
 *
 * `birimli: false` liste satırı için: `"≈ 14,98 ₺"` (birim listenin alt notunda).
 * Dar satırda `₺/kWh` `/` işaretinden kırılıyordu; kısa biçimde boşluklar bölünmez
 * (U+00A0), satır dolarsa fiyat bütün hâlde alta iner.
 */
export function fiyatEtiketi(pricePerKwh: number, birimli = true): string {
  const sayi = String(pricePerKwh).replace('.', ',');
  return birimli ? `≈ ${sayi} ₺/kWh` : `≈\u00A0${sayi}\u00A0₺`;
}

/**
 * İstasyonlar listesinin sıralaması. Mesafe her istasyon için BİR KEZ
 * hesaplanır: eskiden karşılaştırıcının içindeydi (n·log n × 2 haversine —
 * İstanbul'da 3.334 istasyonda ~80 bin) ve satır çizilirken bir kez daha.
 * Bilinmeyen değer (konum/güç/fiyat yok) her iki yönde de sona gider.
 * Anahtar değerleri eşitse (mesafe dışında) yakın olan önce gelir.
 */
export function siraliIstasyonlar(
  stations: readonly Station[],
  siralama: Siralama,
  konum: Coords | null,
  /**
   * İstasyonun kWh fiyatı. Verilmezse yalnız ham `station.price` metni okunur —
   * o alan TomTom'da hep `null`, bu yüzden liste operatör tarifesini (`priceFor`)
   * buradan vermeli; yoksa fiyat sıralaması hiçbir şeyi değiştirmiyordu.
   */
  fiyatOf: (station: Station) => number | null = (s) => fiyatDegeri(s.price),
): MesafeliIstasyon[] {
  const kucukOnce = siralama.yon === 'asc';
  const anahtar = (x: MesafeliIstasyon): number | null => {
    if (siralama.anahtar === 'distance') return x.distanceM;
    if (siralama.anahtar === 'power') return x.station.maxPowerKw;
    return fiyatOf(x.station);
  };
  const satirlar = stations.map((station) => ({
    station,
    distanceM: konum ? distanceMeters(konum, station.coords) : null,
  }));
  const degerler = new Map(satirlar.map((x) => [x, anahtar(x)]));
  return satirlar.sort((a, b) => {
    const da = degerler.get(a) ?? null;
    const db = degerler.get(b) ?? null;
    let sonuc = 0;
    if (da === null && db === null) sonuc = 0;
    else if (da === null) return 1;
    else if (db === null) return -1;
    else sonuc = kucukOnce ? da - db : db - da;
    if (sonuc !== 0 || siralama.anahtar === 'distance') return sonuc;
    // Eşitlikte yakın olan önce. Fiyat ve güç az sayıda değer alıyor (tarife yalnız
    // birkaç operatör × tip; güçte çoğu 22 kW): tek başına bu anahtarlarla listede
    // devasa eşitlik grupları çıkıyor ve grup içi sıra veri kaynağının sırasına kalıyordu.
    return karsilastirSonaBilinmeyen(a.distanceM, b.distanceM);
  });
}

/** Artan karşılaştırma; `null` (bilinmeyen) her zaman sonda, ikisi de `null` ise eşit. */
function karsilastirSonaBilinmeyen(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

/**
 * İlçe süzmesi: `districts` boşsa ilin tamamı; doluysa yalnız `town`'ı
 * seçilenlerden biri olan istasyonlar. Karşılaştırma normalleştirilmiş
 * (`normalizeSearch`): sağlayıcı ilçe adını ASCII yazabiliyor ("Kadikoy"),
 * seçici Türkçe ("Kadıköy"). İlçesi bilinmeyen istasyon ilçe seçiliyken
 * elenir — hangi ilçede olduğunu doğrulayamıyoruz.
 *
 * v1 `StationsScreen`'de vardı, V2'ye taşınırken düşmüştü: seçici ilçeyi
 * çipte gösteriyor ama liste ilin tamamını veriyordu.
 */
export function ilceyeGoreSuz(
  stations: readonly Station[],
  districts: readonly string[],
): Station[] {
  if (districts.length === 0) return [...stations];
  const secili = new Set(districts.map(normalizeSearch));
  return stations.filter((s) => s.town !== null && secili.has(normalizeSearch(s.town.trim())));
}
