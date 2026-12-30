/**
 * `provinceStations/{il}` yazma/okuma — Firestore'un **belge başına 1 MiB**
 * sınırı için parçalama mantığı. `syncEpdkStations.ts` ve
 * `writeProvinceStationCounts.ts` kullanıyor (Firebase Admin SDK).
 *
 * KÜÇÜK İL: eski düzen — istasyonlar ana belgenin `stations` alanında.
 * BÜYÜK İL (İstanbul ~4.500 istasyon): ana belgede `stations` YOK,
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
 * Artan eski parçalar da siliniyor. Hepsi TEK batch: yarıda kalan bir yazma
 * kullanıcıya eksik il göstermesin. `meta` = belgedeki diğer alanlar
 * (`source`, `fetchedAt`).
 */
export async function writeProvince(
  db: Firestore,
  provinceName: string,
  stations: unknown[],
  meta: Record<string, unknown>,
): Promise<{ partCount: number }> {
  const ref = db.collection('provinceStations').doc(provinceName);

  const parcalar = ref.collection('parts');
  const partCount = stations.length > CHUNK_SIZE ? Math.ceil(stations.length / CHUNK_SIZE) : 0;

  const batch = db.batch();
  for (const eski of await parcalar.listDocuments()) {
    if (!(Number(eski.id) < partCount)) batch.delete(eski);
  }
  for (let i = 0; i < partCount; i += 1) {
    batch.set(parcalar.doc(String(i)), {
      stations: stations.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
    });
  }
  batch.set(ref, {
    province: provinceName,
    ...(partCount > 0 ? { partCount } : { stations }),
    ...meta,
  });
  await batch.commit();
  return { partCount };
}
