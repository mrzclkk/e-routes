/**
 * Tek seferlik temizlik — `provinceStations/{il}` belgelerindeki yakın-kopya
 * kayıtları birleştirir. TomTom/Google İSTEĞİ YOK, sadece Firestore okuyup
 * yazıyor. `scanProvinceStations.ts` artık aynı birleştirmeyi tarama anında
 * yapıyor (bkz. `scripts/stationDedup.ts`); bu script yeniden taranmayan
 * illerdeki mevcut kopyaları temizlemek için.
 *
 * NEDEN: EPDK'nın Eylül 2026 halka açık istasyon listesiyle karşılaştırınca
 * ~40 ilde DB fazlası çıktı. Başlıca sebep, bindiren tarama dairelerinden
 * gelen aynı istasyonun farklı id + birkaç metre kaymış kopyaları (~1.588
 * çift, <50 m). Kural: yalnızca aynı işletmecinin 50 m içindeki kayıtları
 * birleştir; farklı işletmeci / işletmecisiz kayıtlara dokunma.
 *
 * ÇALIŞTIRMA:
 *   node --env-file=.env --import tsx scripts/dedupeProvinceStations.ts --dry     (sadece rapor)
 *   node --env-file=.env --import tsx scripts/dedupeProvinceStations.ts           (yaz)
 *   node --env-file=.env --import tsx scripts/dedupeProvinceStations.ts --il=Adana
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { mergeNearDuplicates, type DedupStation } from './stationDedup';
import { readProvince, writeProvince } from './provinceStore';
import { writeProvinceStationCounts } from './writeProvinceStationCounts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const serviceAccountPath = join(__dirname, '.credentials', 'firebase-adminsdk.json');
initializeApp({ credential: cert(JSON.parse(readFileSync(serviceAccountPath, 'utf-8'))) });
const db = getFirestore();

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const ilArg = args.find((a) => a.startsWith('--il='))?.split('=')[1];

  const snap = await db.collection('provinceStations').get();
  let toplamElenen = 0;
  let degisenIl = 0;

  for (const parent of snap.docs) {
    if (ilArg && parent.id !== ilArg) continue;
    const { data, stations: ham } = await readProvince(db, parent.id);
    const stations = ham as DedupStation[];
    if (!data || stations.length === 0) continue;

    const { kept, removed } = mergeNearDuplicates(stations);
    if (removed === 0) continue;

    toplamElenen += removed;
    degisenIl += 1;
    console.log(`${parent.id}: ${stations.length} -> ${kept.length}  (${removed} kopya)`);

    if (!dry) {
      const { province: _p, stations: _s, partCount: _pc, ...digerAlanlar } = data;
      await writeProvince(db, parent.id, kept, { ...digerAlanlar, dedupedAt: Timestamp.now() });
    }
  }

  console.log(
    `\n${dry ? '[DRY] ' : ''}${degisenIl} ilde toplam ${toplamElenen} yakın-kopya ` +
      `${dry ? 'bulundu' : 'birleştirildi'}.`,
  );

  if (!dry && degisenIl > 0) await writeProvinceStationCounts(db);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
