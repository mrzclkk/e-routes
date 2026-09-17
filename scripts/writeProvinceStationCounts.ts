/**
 * Bakım script'i — `meta/provinceStationCounts`'ı hesaplayıp yazar (V2, A2).
 * Uygulamanın PARÇASI DEĞİL; elle ya da tarama/dedupe script'lerinin
 * sonunda, Firebase Admin SDK ile çalışır.
 *
 * NEDEN: Türkiye görünümünde (çerçeve > 12 il) her ilin ~15 bin istasyonunu
 * tek tek yüklemeden il balonlarında sayı göstermek gerekiyor
 * (`useMapStations` A2, `src/services/provinceStationCounts.ts` istemci
 * tarafı okur). Bu belge o sayının tek kaynağı.
 *
 * `all` = `source !== 'google'` olan istasyon sayısı (uygulama zaten eski
 * Google ön-tarama kayıtlarını yayın veri yolundan çıkarıyor — bkz.
 * kararlar.md). `public` = `access !== 'restricted'` olanlar
 * (`passesAccessFilter` ile aynı kural, bkz. `src/store/stationFilters.ts`).
 *
 * ÇALIŞTIRMA:
 *   node --env-file=.env --import tsx scripts/writeProvinceStationCounts.ts
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { TURKEY_PROVINCES } from '../src/data/turkeyProvinces';
import { readProvince } from './provinceStore';

interface RawStation {
  source?: string;
  access?: string;
}

export type ProvinceCounts = Record<string, { all: number; public: number }>;

/** Her ili okuyup `{ all, public }` sayar. Google kaynaklı kayıtlar sayılmaz. */
export async function computeProvinceStationCounts(db: Firestore): Promise<ProvinceCounts> {
  const counts: ProvinceCounts = {};
  for (const province of TURKEY_PROVINCES) {
    const { stations } = await readProvince(db, province.name);
    let all = 0;
    let acik = 0;
    for (const raw of stations as RawStation[]) {
      if (raw.source === 'google') continue;
      all += 1;
      if (raw.access !== 'restricted') acik += 1;
    }
    if (all > 0) counts[province.name] = { all, public: acik };
  }
  return counts;
}

/**
 * Sayıları hesaplayıp `meta/provinceStationCounts`'a yazar. Tarama/dedupe
 * script'lerinin sonunda da çağrılıyor — bu yüzden burada `initializeApp`
 * YOK, `db` çağıran tarafın uygulamasından geliyor (aksi hâlde "default app
 * already exists" hatası).
 */
export async function writeProvinceStationCounts(db: Firestore): Promise<void> {
  const counts = await computeProvinceStationCounts(db);
  await db
    .doc('meta/provinceStationCounts')
    .set({ counts, updatedAt: FieldValue.serverTimestamp() });
  const toplamIstasyon = Object.values(counts).reduce((s, c) => s + c.all, 0);
  console.log(
    `meta/provinceStationCounts yazıldı — ${Object.keys(counts).length} il, toplam ${toplamIstasyon} istasyon.`,
  );
}

const __dirname = dirname(fileURLToPath(import.meta.url));

// Yalnız doğrudan çalıştırılınca (npm run province-counts) kendi Admin
// uygulamasını kurar; tarama/dedupe script'leri kendi `db`'leriyle
// `writeProvinceStationCounts`'u doğrudan çağırıyor.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const serviceAccountPath = join(__dirname, '.credentials', 'firebase-adminsdk.json');
  initializeApp({ credential: cert(JSON.parse(readFileSync(serviceAccountPath, 'utf-8'))) });
  writeProvinceStationCounts(getFirestore()).then(
    () => process.exit(0),
    (hata) => {
      console.error(hata);
      process.exit(1);
    },
  );
}
