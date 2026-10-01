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
 * İstasyonlar listesinin sıralaması. Mesafe her istasyon için BİR KEZ
 * hesaplanır: eskiden karşılaştırıcının içindeydi (n·log n × 2 haversine —
 * İstanbul'da 3.334 istasyonda ~80 bin) ve satır çizilirken bir kez daha.
 * Bilinmeyen değer (konum/güç/fiyat yok) her iki yönde de sona gider.
 */
export function siraliIstasyonlar(
  stations: readonly Station[],
  siralama: Siralama,
  konum: Coords | null,
): MesafeliIstasyon[] {
  const kucukOnce = siralama.yon === 'asc';
  const anahtar = (x: MesafeliIstasyon): number | null => {
    if (siralama.anahtar === 'distance') return x.distanceM;
    if (siralama.anahtar === 'power') return x.station.maxPowerKw;
    return fiyatDegeri(x.station.price);
  };
  const satirlar = stations.map((station) => ({
    station,
    distanceM: konum ? distanceMeters(konum, station.coords) : null,
  }));
  const degerler = new Map(satirlar.map((x) => [x, anahtar(x)]));
  return satirlar.sort((a, b) => {
    const da = degerler.get(a) ?? null;
    const db = degerler.get(b) ?? null;
    if (da === null && db === null) return 0;
    if (da === null) return 1;
    if (db === null) return -1;
    return kucukOnce ? da - db : db - da;
  });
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
