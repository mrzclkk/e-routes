import { getCachedProvinceStations } from '@/services/provinceStationsCache';
import { liveGridSearch } from '@/services/regionSearch';
import { TURKEY_PROVINCES } from '@/data/turkeyProvinces';
import type { Station } from '@/types';

/**
 * İstasyonun `province` alanını, yüklendiği ilin KANONİK Türkçe adıyla
 * damgalar.
 *
 * Sağlayıcı (`tomtom.municipality`) Türkiye'de tutarsız: büyük şehirlerde
 * temiz ("Istanbul", "Mugla") ama bazılarında İngilizce/"Centre" ekli
 * ("Duzce Centre", "Bolu Centre"). Oysa istasyon zaten `provinceStations/{il}`
 * belgesinde, doğru Türkçe il adı altında duruyor — tek doğru kaynak o.
 * Sağlayıcının değerini burada kanonik adla değiştiriyoruz; `town` (ilçe)
 * olduğu gibi kalıyor.
 */
function stampProvince(stations: Station[], canonical: string): Station[] {
  return stations.map((s) => (s.province === canonical ? s : { ...s, province: canonical }));
}

/**
 * "Bir ilin istasyonlarını getir" için tek kapı.
 *
 * 1. `provinceStations/{il}` Firestore belgesini oku (bakım script'i
 *    dolduruyor — bkz. kararlar.md "İl/ilçe bölge araması").
 * 2. Belge yoksa (henüz taranmamış il) ya da okuma patlarsa: canlı 3×3
 *    ızgaraya düş. 81 il tarandığında bu dal tamamen ölür.
 *
 * Her iki yolda da istasyonların `province` alanı `name` (kanonik Türkçe il
 * adı) ile damgalanır — bkz. `stampProvince`.
 *
 * `source` çağırana veriyi nereden aldığını söylüyor — depo bunu "canlı
 * geldi, kısa süre sonra tekrar dene" gibi kararlar için kullanabilir.
 */
export async function loadProvince(
  name: string,
): Promise<{ stations: Station[]; source: 'cache' | 'live' }> {
  const province = TURKEY_PROVINCES.find((p) => p.name === name);
  if (!province) return { stations: [], source: 'cache' };

  // Okuma hatası canlı ızgaraya düşüyor — hem yavaş (9 TomTom isteği) hem
  // eskiden tamamen sessizdi; açılışta istasyonların gecikmesini araştırırken
  // (fark listesi N16) Firestore'un düşüp düşmediği hiçbir yerde görünmüyordu.
  // Uyarı geliştirmede LogBox'ta çıkar, release'te cihaz günlüğüne düşer.
  // Belge hiç yoksa (taranmamış il) uyarı yok: o normal durum.
  const cached = await getCachedProvinceStations(name).catch((hata: unknown) => {
    const kod = (hata as { code?: string } | null)?.code ?? String(hata);
    console.warn(
      `[istasyon] ${name}: Firestore okunamadı (${kod}), canlı TomTom yedeğine düşülüyor`,
    );
    return null;
  });
  if (cached) return { stations: stampProvince(cached, name), source: 'cache' };

  return { stations: stampProvince(await liveGridSearch(province), name), source: 'live' };
}
