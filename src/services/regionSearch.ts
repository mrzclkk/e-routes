import { MAX_SEARCH_RADIUS_M, searchStations } from '@/services/chargingStations';
import { getCachedProvinceStations } from '@/services/provinceStationsCache';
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
 * BİRİNCİL ÇÖZÜM — Firestore önbelleği: `scripts/scanProvinceStations.ts`
 * her ili TomTom'un idari bölge sorgusundan (`search/{il}.json?idxSet=Geo`)
 * gelen GERÇEK `boundingBox`'a göre, çok daha sık bir ızgarayla (32 km
 * aralık, pratikte neredeyse boşluksuz) bir kerelik tarayıp
 * `provinceStations/{il}`'e yazıyor. `searchProvince` önce buraya bakıyor —
 * varsa TomTom'a HİÇ gitmiyor, tam kapsamlı sonuç anında geliyor.
 *
 * YEDEK — canlı ızgara: script 81 ili tek seferde tarayamıyor (TomTom'un
 * günlük kotası buna yetmiyor, bkz. script'in kendi açıklaması). Henüz
 * taranmamış bir il seçilirse aşağıdaki `ilIzgarasi` ile CANLI, ama en
 * fazla 3×3 = 9 hücreye sınırlı bir arama yapılıyor — küçük/orta illerde
 * neredeyse tam, büyük illerde eksik ama tek-merkez-noktaya göre çok daha
 * iyi. Script o ili tarayınca bu yedek yol bir daha hiç kullanılmayacak.
 *
 * Canlı yolun ek maliyeti yok: her hücre `chargingStations.ts`'in kendi
 * bütçe sayacından ve ~1 km ızgaralı 10 dk önbelleğinden geçiyor.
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
 * Bir ilin ızgara noktalarındaki istasyonlar — CANLI TomTom, önbellek
 * kontrolü YOK. `stationRepository.loadProvince` bunu, Firestore önbelleği
 * boş çıktığında yedek olarak çağırıyor.
 *
 * Aramalar paralel yapılıyor; biri patlarsa diğerleri kaybolmuyor (Faz 8'in
 * rota koridoru aramasıyla aynı desen). Hepsi birden patlarsa hata yukarı
 * gidiyor — elimizde sonuç yokken "bu ilde istasyon yok" demek yanlış olur.
 */
export async function liveGridSearch(province: Province): Promise<Station[]> {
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

/**
 * Geriye uyum: önce Firestore önbelleği, yoksa canlı ızgara. Yeni kod
 * `stationRepository.loadProvince` kullanmalı; bu yalnızca eski çağıranlar
 * için duruyor.
 */
export async function searchProvince(province: Province): Promise<Station[]> {
  // Önbellek okuması patlarsa (ör. güvenlik kuralı, geçici ağ hatası) canlı
  // aramaya düşüyoruz — sessizce yutuyoruz çünkü bu bir "hata" değil, "henüz
  // yok" ile aynı muameleyi hak ediyor.
  const onbellek = await getCachedProvinceStations(province.name).catch(() => null);
  if (onbellek) return onbellek;
  return liveGridSearch(province);
}
