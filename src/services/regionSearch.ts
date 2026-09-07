import { MAX_SEARCH_RADIUS_M, searchStations } from '@/services/chargingStations';
import type { Province } from '@/data/turkeyProvinces';
import type { Coords, Station } from '@/types';

/**
 * İl bazlı bölge araması (Faz 10 sonrası, Selim'in bıraktığı `src/gecici/regionSearch.ts`
 * yerine).
 *
 * SORUN: `searchStations(center, radiusMeters)` `MAX_SEARCH_RADIUS_M`'nin (25 km)
 * üstünde boş liste dönüyor — TomTom'un 100 sonuç tavanını ve kotayı korumak
 * için bilinçli bir sınır. Ama bir il genelde 25 km'den çok daha geniş
 * (Konya ~280 km). Tek merkez noktasından aramak ilin yalnızca merkez
 * civarını görürdü.
 *
 * ÇÖZÜM: TomTom'un idari bölge sorgusu (`search/{il}.json?idxSet=Geo`) her il
 * için GERÇEK bir `boundingBox` veriyor — bunu 2026-09-07'de bir kerelik
 * çektik, `src/data/turkeyProvinces.ts`'e gömdük (çalışma zamanında ek
 * istek yok). Bu sınırı ızgaraya bölüp her hücreyi ayrı arıyoruz.
 *
 * NEDEN TAM KAPSAMA DEĞİL: Konya'yı boşluksuz taramak ~100 hücre (100 istek)
 * gerektirir — tek bir il görüntülemesi için günlük kotanın (2000) %5'i.
 * Bunun yerine ızgara en fazla 3×3 = 9 hücreyle sınırlı: küçük/orta iller
 * (Türkiye'nin çoğu) zaten 1-4 hücreyle neredeyse tam kapsanıyor, büyük
 * iller (Konya, Antalya, Ankara, Sivas...) merkez-tek-nokta aramaya göre
 * çok daha iyi ama hâlâ eksiksiz değil. Bu bir denge kararı; kararlar.md'de.
 *
 * Ek maliyet YOK: her hücre `chargingStations.ts`'in kendi bütçe sayacından
 * ve ~1 km ızgaralı 10 dk önbelleğinden geçiyor — aynı il 10 dakika içinde
 * tekrar açılırsa hücreler önbellekten gelir, aynı Faz 8'in rota koridoru
 * araması gibi.
 */

/** Bir ilin ızgarası en fazla bu kadar hücreye bölünüyor (satır × sütun ayrı ayrı). */
const MAX_GRID_DIM = 3;

/**
 * Hücre merkezleri arası hedef aralık.
 *
 * Arama yarıçapı (`MAX_SEARCH_RADIUS_M`, 25 km) bundan büyük tutuluyor ki
 * komşu dairelerin arasında taranmayan köşe kalmasın — iki dairenin
 * merkezleri arası `r*√2`'den küçük olursa (burada ~35 km) aradaki en uzak
 * nokta bile en az bir daireye giriyor.
 */
const CELL_SPACING_KM = 35;

const KM_PER_DEGREE_LAT = 111;

/** İlin coğrafi kutusunu, en fazla `MAX_GRID_DIM × MAX_GRID_DIM` hücreye bölen arama noktaları. */
function ilIzgarasi(province: Province): Coords[] {
  const { north, south, east, west } = province.boundingBox;

  const heightKm = (north - south) * KM_PER_DEGREE_LAT;
  const ortalamaEnlemRad = ((north + south) / 2) * (Math.PI / 180);
  const widthKm = (east - west) * KM_PER_DEGREE_LAT * Math.cos(ortalamaEnlemRad);

  const satir = Math.min(MAX_GRID_DIM, Math.max(1, Math.ceil(heightKm / CELL_SPACING_KM)));
  const sutun = Math.min(MAX_GRID_DIM, Math.max(1, Math.ceil(widthKm / CELL_SPACING_KM)));

  const noktalar: Coords[] = [];
  for (let i = 0; i < satir; i += 1) {
    for (let j = 0; j < sutun; j += 1) {
      noktalar.push({
        latitude: north - ((i + 0.5) / satir) * (north - south),
        longitude: west + ((j + 0.5) / sutun) * (east - west),
      });
    }
  }
  return noktalar;
}

function dedupe(stations: Station[]): Station[] {
  const benzersiz = new Map<string, Station>();
  for (const istasyon of stations) benzersiz.set(istasyon.id, istasyon);
  return [...benzersiz.values()];
}

/**
 * Bir ilin ızgara noktalarındaki istasyonları arar, tekilleştirip döndürür.
 *
 * Aramalar paralel yapılıyor; biri patlarsa diğerleri kaybolmuyor (Faz 8'in
 * rota koridoru aramasıyla aynı desen). Hepsi birden patlarsa hata yukarı
 * gidiyor — elimizde sonuç yokken "bu ilde istasyon yok" demek yanlış olur.
 */
export async function searchProvince(province: Province): Promise<Station[]> {
  const noktalar = ilIzgarasi(province);

  const sonuclar = await Promise.all(
    noktalar.map((nokta) =>
      searchStations(nokta, MAX_SEARCH_RADIUS_M).then(
        (liste): { liste: Station[]; hata?: unknown } => ({ liste }),
        (hata: unknown) => ({ liste: [] as Station[], hata }),
      ),
    ),
  );

  const basarisiz = sonuclar.filter((s) => s.hata !== undefined);
  if (basarisiz.length === sonuclar.length && sonuclar.length > 0) {
    throw basarisiz[0].hata;
  }

  return dedupe(sonuclar.flatMap((s) => s.liste));
}
