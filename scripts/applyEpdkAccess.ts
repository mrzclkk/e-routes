/**
 * `scripts/matchEpdk.ts` çıktısını (`scripts/.cache/epdk-match.json`)
 * `provinceStations` belgelerine işler: her istasyona `access` alanı ekler
 * (`public` | `restricted` | `unknown`). Uygulamanın PARÇASI DEĞİL; elle,
 * Firebase Admin SDK ile. Eşleşmeyen istasyon `unknown` alıyor.
 *
 * Uygulama yalnızca `restricted` olanları varsayılan görünümde gizliyor
 * (Filtrele → "Özel istasyonlar: Göster" ile geri gelir).
 *
 * ÇALIŞTIRMA:
 *   node --env-file=.env --import tsx scripts/applyEpdkAccess.ts --dry
 *   node --env-file=.env --import tsx scripts/applyEpdkAccess.ts
 *   node --env-file=.env --import tsx scripts/applyEpdkAccess.ts --il=Ankara
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { readProvince, writeProvince } from './provinceStore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MATCH_PATH = join(__dirname, '.cache', 'epdk-match.json');

initializeApp({
  credential: cert(
    JSON.parse(readFileSync(join(__dirname, '.credentials', 'firebase-adminsdk.json'), 'utf-8')),
  ),
});
const db = getFirestore();

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const ilArg = args.find((a) => a.startsWith('--il='))?.split('=')[1];

  if (!existsSync(MATCH_PATH)) throw new Error(`${MATCH_PATH} yok — önce: npm run match-epdk`);
  const { dbAccess } = JSON.parse(readFileSync(MATCH_PATH, 'utf-8')) as {
    dbAccess: Record<string, 'public' | 'restricted'>;
  };
  console.log(`Eşleşme dosyasında ${Object.keys(dbAccess).length} istasyon etiketli.`);

  const snap = await db.collection('provinceStations').get();
  const total = { public: 0, restricted: 0, unknown: 0 };
  let degisenIl = 0;

  for (const parent of snap.docs) {
    if (ilArg && parent.id !== ilArg) continue;
    const { data, stations } = await readProvince(db, parent.id);
    if (!data || stations.length === 0) continue;

    const c = { public: 0, restricted: 0, unknown: 0 };
    const yeni = (stations as { id: string; access?: string }[]).map((s) => {
      const a = dbAccess[s.id] ?? 'unknown';
      c[a] += 1;
      return { ...s, access: a };
    });
    total.public += c.public;
    total.restricted += c.restricted;
    total.unknown += c.unknown;
    degisenIl += 1;
    console.log(
      `${parent.id}: ${c.public} halka açık, ${c.restricted} özel, ${c.unknown} bilinmiyor`,
    );

    if (!dry) {
      const { province: _p, stations: _s, partCount: _pc, ...meta } = data;
      await writeProvince(db, parent.id, yeni, { ...meta, accessTaggedAt: Timestamp.now() });
    }
  }

  console.log(
    `\n${dry ? '[DRY] ' : ''}${degisenIl} il. TOPLAM: ${total.public} halka açık, ` +
      `${total.restricted} özel (gizlenecek), ${total.unknown} bilinmiyor.`,
  );
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
