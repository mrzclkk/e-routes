import { doc, getDoc } from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import type { Station } from '@/types';

/**
 * Google Places politikası, izin verilen geçici önbellek istisnalarının yanında
 * sonuçların önceden toplu çekilmesini de (pre-fetch) yasaklıyor. Eski bakım
 * script'inin Firestore'a eklemiş olabileceği kayıtları bu yüzden yaşı ne
 * olursa olsun yayın veri yolundan çıkarıyoruz. Google Maps yalnızca harita
 * sağlayıcısı olarak kullanılmaya devam eder; istasyon listesi EPDK'dan gelir.
 */
export function excludePrefetchedGoogleStations(stations: Station[]): Station[] {
  if (!stations.some((station) => station.source === 'google')) return stations;
  return stations.filter((station) => station.source !== 'google');
}

/**
 * Büyük iller (İstanbul ~4.500 istasyon) Firestore'un 1 MiB belge sınırını
 * aşıyor; `scripts/syncEpdkStations.ts` onları ana belgede `partCount` +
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
 * İl bazlı istasyon listesi — `provinceStations/{il}`.
 *
 * `scripts/syncEpdkStations.ts` (elle çalıştırılan bakım script'i) EPDK
 * Şarj@TR'nin resmî listesini il il buraya yazıyor; uygulama yalnız okuyor.
 *
 * Belge yoksa `null` dönüyor; `stationRepository` o durumda canlı aramaya
 * düşüyor.
 */
export async function getCachedProvinceStations(provinceName: string): Promise<Station[] | null> {
  const snapshot = await getDoc(doc(getDb(), 'provinceStations', provinceName));
  const data = snapshot.data();
  if (!data) return null;

  // Küçük il: istasyonlar belgenin içinde.
  if (Array.isArray(data.stations)) {
    return excludePrefetchedGoogleStations(data.stations as Station[]);
  }

  // Büyük il: parçalara bölünmüş (bkz. readParts).
  const partCount = typeof data.partCount === 'number' ? data.partCount : 0;
  if (partCount <= 0) return null;
  const birlesik = await readParts(provinceName, partCount);
  const izinli = excludePrefetchedGoogleStations(birlesik);
  return izinli.length > 0 ? izinli : null;
}
