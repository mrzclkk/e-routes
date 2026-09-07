/**
 * Bakım script'i — operatör tarifelerini Firestore'a yazar
 * (`operatorPrices/{operatorSlug}`). Uygulamanın PARÇASI DEĞİL.
 *
 * NEDEN ELLE: fiyatı ne TomTom ne OCM veriyor (`Station.price` TomTom'da hep
 * null). Operatörler tarifeyi kendi sitelerinde yayımlıyor ve sayfa yapıları
 * birbirini tutmuyor; bir kısmı bot korumasının arkasında. Yani otomatik
 * kazıma hem kırılgan hem de sitelerin şartlarına takılabilir. Bunun yerine:
 * fiyat İNSAN tarafından okunup buraya yazılıyor, uygulama sadece okuyor.
 *
 * TAZELEME: elektrik tarifeleri sık değişiyor. Aşağıdaki `checkedAt`
 * alanları uygulamada kullanıcıya gösteriliyor -- yani eski bir tarife
 * "belki eski" olarak görünüyor, sessizce yanlış görünmüyor. Fiyatları
 * güncelleyen kişi `checkedAt`'i de güncellemeli.
 *
 * ÇALIŞTIRMA:
 *   npm run seed-operator-prices
 *   npm run seed-operator-prices -- --force   (var olanların üzerine yaz)
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const serviceAccountPath = join(__dirname, '.credentials', 'firebase-adminsdk.json');
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

const COLLECTION = 'operatorPrices';
const force = process.argv.includes('--force');

interface Tarife {
  id: string;
  operator: string;
  aliases: string[];
  acPricePerKwh: number | null;
  dcPricePerKwh: number | null;
  hpcPricePerKwh: number | null;
  currency: string;
  sourceUrl: string;
  checkedAt: string;
}

/**
 * 7 Eylül 2026'da operatörlerin kendi fiyat sayfalarından okundu.
 *
 * Liste kısa çünkü her operatör fiyatını açıkça yayımlamıyor:
 *   - WAT Mobilite: fiyat menüsü JavaScript ile açılıyor, sayfa çekilemedi
 *   - Voltrun: site bot doğrulama ekranının arkasında
 *   - Otopriz, Sharz, En Yakıt vb.: tahmin edilen fiyat sayfaları 404
 * Bunlar elle bakılıp Firebase Console'dan eklenmeli. Veri setindeki
 * istasyonların ~%30'unun operatörü zaten bilinmiyor; onlar için fiyat
 * hiçbir zaman gösterilemeyecek.
 */
const TARIFELER: Tarife[] = [
  {
    id: 'zes',
    operator: 'ZES',
    aliases: ['ZES', 'Zes', 'ZES Dijital'],
    acPricePerKwh: 9.99,
    // Sayfada DC-1 ve DC-2 diye iki tarife var; DC-2 yüksek güçlü olan.
    dcPricePerKwh: 12.99,
    hpcPricePerKwh: 16.49,
    currency: 'TRY',
    sourceUrl: 'https://zes.net/tr/fiyatlandirma',
    checkedAt: '2026-09-07',
  },
  {
    id: 'trugo',
    operator: 'Trugo',
    aliases: ['Trugo', 'TRUGO'],
    acPricePerKwh: 9.95,
    dcPricePerKwh: 14.98,
    // Trugo tek bir DC tarifesi yayımlıyor, ayrı HPC fiyatı yok.
    hpcPricePerKwh: null,
    currency: 'TRY',
    sourceUrl: 'https://trugo.com.tr/price',
    checkedAt: '2026-09-07',
  },
  {
    id: 'oncharge',
    operator: 'Oncharge',
    aliases: ['Oncharge', 'oncharge', 'OnCharge', 'On Charge'],
    acPricePerKwh: 9.99,
    dcPricePerKwh: 13.5,
    // 720 kW'a kadar DC cihaz satıyorlar ama fiyat sayfasında tek bir DC
    // tarifesi var, ayrı HPC fiyatı yok.
    hpcPricePerKwh: null,
    currency: 'TRY',
    sourceUrl: 'https://oncharge.com.tr/fiyatlar',
    checkedAt: '2026-09-07',
  },
];

async function main() {
  console.log(`${TARIFELER.length} operatör işlenecek (force: ${force}).`);
  let yazilan = 0;
  let atlanan = 0;

  for (const { id, ...veri } of TARIFELER) {
    const ref = db.collection(COLLECTION).doc(id);
    if (!force && (await ref.get()).exists) {
      atlanan += 1;
      continue;
    }
    await ref.set(veri);
    yazilan += 1;
    console.log(`  yazıldı: ${id}`);
  }

  console.log(`\nBitti. Yazılan: ${yazilan}, atlanan: ${atlanan}.`);
}

main().catch((hata) => {
  console.error(hata);
  process.exit(1);
});
