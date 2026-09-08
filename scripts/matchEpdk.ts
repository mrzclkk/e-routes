/**
 * EPDK kaydı ↔ DB istasyonu eşleştirme — RAPOR üretir, şemaya/uygulamaya
 * DOKUNMAZ. `scripts/geocodeEpdk.ts` çıktısını (`.cache/epdk-geocoded.json`)
 * ve `provinceStations` DB'sini okur, il il eşleştirir.
 *
 * Çıktı:
 *  - konsola özet tablo (il başına: eşleşen halka açık / özel / eşleşmeyen)
 *  - `scripts/.cache/epdk-match.json` — DB istasyon id → 'public'|'restricted'
 *    ve il özetleri (ileride uygulama süzmesi için hazır)
 *
 * ÇALIŞTIRMA:
 *   node --env-file=.env --import tsx scripts/matchEpdk.ts
 *   node --env-file=.env --import tsx scripts/matchEpdk.ts --il=Ankara
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { matchProvince, type DbStation, type EpdkRow, type Hizmet } from './epdkMatch';
import { readProvince } from './provinceStore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CSV_PATH = join(__dirname, '.data', 'epdk-stations.csv');
const GEO_CACHE = join(__dirname, '.cache', 'epdk-geocoded.json');
const OUT_PATH = join(__dirname, '.cache', 'epdk-match.json');

initializeApp({
  credential: cert(
    JSON.parse(readFileSync(join(__dirname, '.credentials', 'firebase-adminsdk.json'), 'utf-8')),
  ),
});
const db = getFirestore();

const TR_FOLD: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  I: 'i',
  İ: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};
const foldTr = (s: string) =>
  [...s.trim()]
    .map((c) => TR_FOLD[c] ?? c)
    .join('')
    .toUpperCase();

interface GeoResult {
  lat: number | null;
  lng: number | null;
  locationType: string;
  formatted: string;
}

function parseCsv(text: string): string[][] {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.length > 0)
    .map((l) => l.split(';'));
}

async function main() {
  const ilArg = process.argv
    .slice(2)
    .find((a) => a.startsWith('--il='))
    ?.split('=')[1];

  if (!existsSync(GEO_CACHE)) {
    throw new Error(`${GEO_CACHE} yok — önce: npm run geocode-epdk`);
  }
  const geo: Record<string, GeoResult> = JSON.parse(readFileSync(GEO_CACHE, 'utf-8'));
  const csv = parseCsv(readFileSync(CSV_PATH, 'utf-8')).slice(1);

  const num = (s: string) => Number(s.replace(/\./g, '').replace(',', '.')) || 0;

  // EPDK satırlarını geocode sonucuyla birleştir, il il grupla.
  const epdkByProv = new Map<string, EpdkRow[]>();
  let geocodeYok = 0;
  for (const c of csv) {
    if (c.length < 14 || !c[0]) continue;
    const g = geo[c[0].trim()];
    if (!g || g.lat === null || g.lng === null) {
      geocodeYok += 1;
      continue;
    }
    const key = foldTr(c[8]);
    const row: EpdkRow = {
      srjNo: c[0].trim(),
      name: c[1].trim(),
      marka: c[3].trim(),
      hizmet: c[2].trim() === 'Halka Açık' ? 'public' : 'restricted',
      il: c[8].trim(),
      ilce: c[7].trim(),
      socketCount: num(c[9]),
      maxPowerKw: num(c[13]),
      lat: g.lat,
      lng: g.lng,
      locationType: g.locationType,
    };
    (epdkByProv.get(key) ?? epdkByProv.set(key, []).get(key)!).push(row);
  }

  const snap = await db.collection('provinceStations').get();
  const provinces = snap.docs
    .map((d) => d.id)
    .filter((id) => !ilArg || id.toLocaleLowerCase('tr') === ilArg.toLocaleLowerCase('tr'));

  const rapor: {
    il: string;
    db: number;
    public: number;
    restricted: number;
    unknown: number;
    epdkEksik: number;
    epdkEksikHalka: number;
  }[] = [];
  const dbAccessAll: Record<string, Hizmet> = {};

  for (const il of provinces) {
    const { stations } = await readProvince(db, il);
    const dbSt = (stations as Record<string, unknown>[])
      .filter((s) => s.coords && typeof (s.coords as { latitude?: number }).latitude === 'number')
      .map((s): DbStation => ({
        id: String(s.id),
        name: String(s.name ?? ''),
        operator: (s.operator as string | null) ?? null,
        coords: s.coords as { latitude: number; longitude: number },
        connectorCount: s.connectorCount as number | undefined,
        maxPowerKw: (s.maxPowerKw as number | null | undefined) ?? null,
      }));
    const epdk = epdkByProv.get(foldTr(il)) ?? [];
    const m = matchProvince(epdk, dbSt);
    for (const [id, h] of m.dbAccess) dbAccessAll[id] = h;
    rapor.push({
      il,
      db: dbSt.length,
      public: m.matchedPublic,
      restricted: m.matchedRestricted,
      unknown: m.unmatchedDb,
      epdkEksik: m.unmatchedEpdk,
      epdkEksikHalka: m.unmatchedEpdkPublic,
    });
  }

  rapor.sort((a, b) => b.db - a.db);
  const pad = (s: string | number, n: number) => String(s).padStart(n);
  console.log(
    `\n${'İL'.padEnd(16)}${pad('DB', 6)}${pad('halkaAçık', 11)}${pad('özel', 7)}${pad('bilinmiyor', 12)}${pad('EPDKeksik', 11)}${pad('(halkaAçık)', 12)}`,
  );
  console.log('-'.repeat(75));
  const T = { db: 0, pub: 0, res: 0, unk: 0, ee: 0, eeh: 0 };
  for (const r of rapor) {
    console.log(
      `${r.il.padEnd(16)}${pad(r.db, 6)}${pad(r.public, 11)}${pad(r.restricted, 7)}${pad(r.unknown, 12)}${pad(r.epdkEksik, 11)}${pad(r.epdkEksikHalka, 12)}`,
    );
    T.db += r.db;
    T.pub += r.public;
    T.res += r.restricted;
    T.unk += r.unknown;
    T.ee += r.epdkEksik;
    T.eeh += r.epdkEksikHalka;
  }
  console.log('-'.repeat(75));
  console.log(
    `${'TOPLAM'.padEnd(16)}${pad(T.db, 6)}${pad(T.pub, 11)}${pad(T.res, 7)}${pad(T.unk, 12)}${pad(T.ee, 11)}${pad(T.eeh, 12)}`,
  );
  console.log(
    `\nDB'nin %${((T.pub / T.db) * 100).toFixed(0)}'i halka açık eşleşti, ` +
      `%${((T.res / T.db) * 100).toFixed(0)}'i özel, %${((T.unk / T.db) * 100).toFixed(0)}'i EPDK'de bulunamadı.`,
  );
  console.log(`Geocode edilememiş EPDK satırı (eşleştirmeye girmedi): ${geocodeYok}`);

  writeFileSync(
    OUT_PATH,
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      summary: rapor,
      dbAccess: dbAccessAll,
    }),
  );
  console.log(`\nAyrıntı: ${OUT_PATH}  (DB id → 'public'|'restricted', il özetleri)`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
