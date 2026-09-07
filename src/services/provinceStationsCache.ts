import { doc, getDoc } from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import type { Station } from '@/types';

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
  if (!data || !Array.isArray(data.stations)) return null;
  return data.stations as Station[];
}
