import { doc, getDoc } from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import type { Station } from '@/types';

/**
 * Büyük iller (İstanbul ~2.700 istasyon) Firestore'un 1 MiB belge sınırını
 * aşıyor; `scripts/scanProvinceStations.ts` onları ana belgede `partCount` +
 * `provinceStations/{il}/parts/{n}` alt koleksiyonuna bölüyor. Küçük illerde
 * istasyonlar hâlâ ana belgenin içinde. Yazma tarafı: `scripts/provinceStore.ts`.
 */
async function readParts(provinceName: string, partCount: number): Promise<Station[]> {
  const db = getDb();
  const parcalar = await Promise.all(
    Array.from({ length: partCount }, (_, i) =>
      getDoc(doc(db, 'provinceStations', provinceName, 'parts', String(i))),
    ),
  );
  const stations: Station[] = [];
  for (const p of parcalar) {
    const arr = p.data()?.stations;
    if (Array.isArray(arr)) stations.push(...(arr as Station[]));
  }
  return stations;
}

/**
 * İl bazlı istasyon önbelleği — `provinceStations/{il}` (Faz "bölge araması").
 *
 * `src/services/regionSearch.ts`'in canlı ızgara aramasının yerini alıyor:
 * o, her il görünümünde TomTom'a en fazla 9 istekle sınırlı bir tarama
 * yapıyordu (büyük illerde eksik kalıyordu). Bu koleksiyonu
 * `scripts/scanProvinceStations.ts` — elle çalıştırılan bir bakım script'i —
 * çok daha sık bir ızgarayla (32 km aralık, pratikte neredeyse boşluksuz)
 * bir kerelik dolduruyor. Uygulama artık TomTom'a hiç gitmeden okuyor.
 *
 * Henüz taranmamış bir il için `null` dönüyor; çağıran taraf
 * (`regionSearch.ts`) o durumda canlı aramaya düşüyor — 81 il tek seferde
 * taranmadığı için (TomTom'un günlük kotası buna yetmiyor) bu geri düşüş
 * kalıcı bir davranış, yalnızca script tamamlanana kadar geçici bir durum
 * değil.
 */
export async function getCachedProvinceStations(provinceName: string): Promise<Station[] | null> {
  const snapshot = await getDoc(doc(getDb(), 'provinceStations', provinceName));
  const data = snapshot.data();
  if (!data) return null;

  // Küçük il: istasyonlar belgenin içinde.
  if (Array.isArray(data.stations)) return data.stations as Station[];

  // Büyük il: parçalara bölünmüş (bkz. readParts).
  const partCount = typeof data.partCount === 'number' ? data.partCount : 0;
  if (partCount <= 0) return null;
  const birlesik = await readParts(provinceName, partCount);
  return birlesik.length > 0 ? birlesik : null;
}
