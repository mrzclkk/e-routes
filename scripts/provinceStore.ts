/**
 * `provinceStations/{il}` yazma/okuma — Firestore'un **belge başına 1 MiB**
 * sınırı için parçalama mantığı. `scanProvinceStations.ts`,
 * `dedupeProvinceStations.ts` ve veri temizlik script'leri ortak kullanıyor
 * (hepsi Firebase Admin SDK).
 *
 * KÜÇÜK İL: eski düzen — istasyonlar ana belgenin `stations` alanında.
 * BÜYÜK İL (İstanbul ~2.700 istasyon → ~1,4 MB): ana belgede `stations` YOK,
 * onun yerine `partCount`; istasyonlar `provinceStations/{il}/parts/{n}`
 * alt koleksiyonundaki belgelere `CHUNK_SIZE`'lık dilimler hâlinde yazılıyor.
 *
 * Uygulama tarafındaki okuma `src/services/provinceStationsCache.ts` içinde,
 * aynı mantığın Web SDK sürümü.
 */
import type { DocumentData, Firestore } from 'firebase-admin/firestore';

/** Bir parça belgesindeki en fazla istasyon. ~800 × ~550 B ≈ 440 KB — 1 MiB'ın rahat altı. */
export const CHUNK_SIZE = 800;

interface ProvinceRead {
  /** Belge yoksa null. */
  data: DocumentData | null;
  /** İstasyonlar — inline ya da parçalardan birleştirilmiş. Belge yoksa []. */
  stations: unknown[];
}

/** İl belgesini (ve gerekiyorsa parçalarını) okuyup istasyonları birleştirir. */
export async function readProvince(db: Firestore, provinceName: string): Promise<ProvinceRead> {
  const ref = db.collection('provinceStations').doc(provinceName);
  const snap = await ref.get();
  if (!snap.exists) return { data: null, stations: [] };
  const data = snap.data() ?? {};

  if (Array.isArray(data.stations)) return { data, stations: data.stations };

  const partCount = typeof data.partCount === 'number' ? data.partCount : 0;
  if (partCount <= 0) return { data, stations: [] };

  const parts = await Promise.all(
    Array.from({ length: partCount }, (_, i) => ref.collection('parts').doc(String(i)).get()),
  );
  const stations: unknown[] = [];
  for (const p of parts) {
    const arr = p.data()?.stations;
    if (Array.isArray(arr)) stations.push(...arr);
  }
  return { data, stations };
}

/**
 * İl belgesini yazar. `stations` CHUNK_SIZE'ı aşarsa alt koleksiyona böler,
 * ana belgeye `partCount` koyar; aşmıyorsa istasyonları ana belgeye gömer.
 * Her iki durumda da eski parça belgeleri siliniyor (sayı değişmiş ya da
 * il artık küçülmüş olabilir). `meta` = belgede tutulacak diğer alanlar
 * (`fetchedAt`, `filteredAt`, `googleEnrichedAt`, `dedupedAt` …).
 */
export async function writeProvince(
  db: Firestore,
  provinceName: string,
  stations: unknown[],
  meta: Record<string, unknown>,
): Promise<{ partCount: number }> {
  const ref = db.collection('provinceStations').doc(provinceName);

  const eskiParcalar = await ref.collection('parts').listDocuments();
  await Promise.all(eskiParcalar.map((d) => d.delete()));

  if (stations.length <= CHUNK_SIZE) {
    await ref.set({ province: provinceName, stations, ...meta });
    return { partCount: 0 };
  }

  const partCount = Math.ceil(stations.length / CHUNK_SIZE);
  const batch = db.batch();
  for (let i = 0; i < partCount; i += 1) {
    batch.set(ref.collection('parts').doc(String(i)), {
      stations: stations.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
    });
  }
  batch.set(ref, { province: provinceName, partCount, ...meta });
  await batch.commit();
  return { partCount };
}
