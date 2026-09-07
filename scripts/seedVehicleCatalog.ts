/**
 * Bakım script'i — araç kataloğunu Firestore'a yazar (`vehicleCatalog/{id}`).
 * Uygulamanın PARÇASI DEĞİL; elle, Firebase Admin SDK ile çalışır.
 *
 * NEDEN: katalog eskiden yalnızca `src/data/vehicleCatalog.ts` içindeydi, yani
 * yeni bir model (ör. BYD Atto 2) eklemek kod değişikliği + yeni uygulama
 * sürümü demekti. Artık uygulama Firestore'dan okuyor; bu script statik
 * listeyi oraya bir kerelik taşıyor. SONRAKİ eklemeler için script'e gerek
 * yok — Firebase Console → Firestore → vehicleCatalog → "Add document".
 *
 * ÇALIŞTIRMA:
 *   npm run seed-vehicle-catalog
 *   npm run seed-vehicle-catalog -- --force   (var olan belgelerin üzerine yaz)
 *
 * IDEMPOTENT: belge kimliği marka+modelden türetiliyor, aynı model iki kez
 * yazılmıyor. `--force` olmadan var olan belgelere DOKUNMUYOR — Console'dan
 * elle düzeltilmiş bir kaydı script'i tekrar çalıştırınca ezmesin diye.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { VEHICLE_CATALOG, type VehicleModel } from '../src/data/vehicleCatalog';

const __dirname = dirname(fileURLToPath(import.meta.url));

const serviceAccountPath = join(__dirname, '.credentials', 'firebase-adminsdk.json');
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

const COLLECTION = 'vehicleCatalog';
const force = process.argv.includes('--force');

/**
 * Belge kimliği: "byd-atto-3". Otomatik kimlik yerine türetilmiş kimlik,
 * script'i tekrar çalıştırınca aynı modelin ikinci bir kopyasının
 * oluşmamasını sağlıyor.
 */
function belgeKimligi(model: VehicleModel): string {
  return `${model.make} ${model.model}`
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function main() {
  console.log(`${VEHICLE_CATALOG.length} model işlenecek (force: ${force}).`);

  let yazilan = 0;
  let atlanan = 0;

  for (const model of VEHICLE_CATALOG) {
    const ref = db.collection(COLLECTION).doc(belgeKimligi(model));

    if (!force) {
      const mevcut = await ref.get();
      if (mevcut.exists) {
        atlanan += 1;
        continue;
      }
    }

    await ref.set({
      make: model.make,
      model: model.model,
      batteryCapacityKwh: model.batteryCapacityKwh,
      maxChargePowerKw: model.maxChargePowerKw,
      connectorTypes: model.connectorTypes,
    });
    yazilan += 1;
    console.log(`  yazıldı: ${ref.id}`);
  }

  console.log(`\nBitti. Yazılan: ${yazilan}, atlanan (zaten vardı): ${atlanan}.`);
}

main().catch((hata) => {
  console.error(hata);
  process.exit(1);
});
