/**
 * Google Places toplu ön-taramasıyla daha önce yazılmış istasyonları Firestore
 * `provinceStations` belgelerinden kaldırır. Varsayılan mod salt okunur ön
 * izlemedir; gerçek yazma için bilinçli olarak `--apply` verilmelidir.
 *
 * ÇALIŞTIRMA:
 *   npm run remove-google-stations
 *   npm run remove-google-stations -- --apply
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readProvince, writeProvince } from './provinceStore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const serviceAccountPath = join(__dirname, '.credentials', 'firebase-adminsdk.json');
initializeApp({ credential: cert(JSON.parse(readFileSync(serviceAccountPath, 'utf-8'))) });
const db = getFirestore();

interface StoredStation {
  source?: string;
}

async function main() {
  const apply = process.argv.includes('--apply');
  const snapshot = await db.collection('provinceStations').get();
  let changedProvinces = 0;
  let removedStations = 0;

  for (const parent of snapshot.docs) {
    const { data, stations: raw } = await readProvince(db, parent.id);
    if (!data) continue;
    const stations = raw as StoredStation[];
    const allowed = stations.filter((station) => station.source !== 'google');
    const removed = stations.length - allowed.length;
    if (removed === 0) continue;

    changedProvinces += 1;
    removedStations += removed;
    console.log(`${parent.id}: ${removed} Google kaydı kaldırılacak`);

    if (apply) {
      const {
        province: _province,
        stations: _stations,
        partCount: _partCount,
        googleEnrichedAt: _googleEnrichedAt,
        ...metadata
      } = data;
      await writeProvince(db, parent.id, allowed, metadata);
    }
  }

  console.log(
    `${apply ? '[UYGULANDI]' : '[ÖN İZLEME]'} ${changedProvinces} ilde ${removedStations} Google kaydı.`,
  );
  if (!apply && removedStations > 0) {
    console.log(
      'Sonucu kontrol ettikten sonra yazmak için: npm run remove-google-stations -- --apply',
    );
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
