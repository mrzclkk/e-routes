import { getCachedProvinceStations } from '@/services/provinceStationsCache';
import { liveGridSearch } from '@/services/regionSearch';
import { TURKEY_PROVINCES } from '@/data/turkeyProvinces';
import type { Station } from '@/types';

/**
 * "Bir ilin istasyonlarını getir" için tek kapı.
 *
 * 1. `provinceStations/{il}` Firestore belgesini oku (bakım script'i
 *    dolduruyor — bkz. kararlar.md "İl/ilçe bölge araması").
 * 2. Belge yoksa (henüz taranmamış il) ya da okuma patlarsa: canlı 3×3
 *    ızgaraya düş. 81 il tarandığında bu dal tamamen ölür.
 *
 * `source` çağırana veriyi nereden aldığını söylüyor — depo bunu "canlı
 * geldi, kısa süre sonra tekrar dene" gibi kararlar için kullanabilir.
 */
export async function loadProvince(
  name: string,
): Promise<{ stations: Station[]; source: 'cache' | 'live' }> {
  const province = TURKEY_PROVINCES.find((p) => p.name === name);
  if (!province) return { stations: [], source: 'cache' };

  const cached = await getCachedProvinceStations(name).catch(() => null);
  if (cached) return { stations: cached, source: 'cache' };

  return { stations: await liveGridSearch(province), source: 'live' };
}
