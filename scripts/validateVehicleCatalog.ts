/**
 * Araç kataloğu kaynak tablosunu doğrular (G-26). Tek komut:
 *
 *   npm run validate-vehicle-catalog                      # scripts/data/vehicleCatalog.csv
 *   npm run validate-vehicle-catalog -- baska/dosya.csv   # başka bir dosya
 *
 * Hata varsa çıkış kodu 1 (sonraki adımlar — yükleyici, CI — buna bakabilsin).
 * Uyarılar çıkış kodunu değiştirmez. Kurallar `vehicleCatalogCsv.ts` içinde.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  aracCsvOku,
  aracSatirlariniDogrula,
  yuklenebilirSatirlar,
  type Bulgu,
} from './vehicleCatalogCsv';

const VARSAYILAN_DOSYA = join(
  dirname(fileURLToPath(import.meta.url)),
  'data',
  'vehicleCatalog.csv',
);
const dosya = process.argv[2] ?? VARSAYILAN_DOSYA;

let metin: string;
try {
  metin = readFileSync(dosya, 'utf-8');
} catch {
  console.error(`Dosya okunamadı: ${dosya}`);
  process.exit(1);
}

const okunan = aracCsvOku(metin);
const bulgular: Bulgu[] = [
  ...okunan.bulgular,
  ...aracSatirlariniDogrula(okunan.satirlar, new Date()),
];
const hatalar = bulgular.filter((b) => b.seviye === 'hata');
const uyarilar = bulgular.filter((b) => b.seviye === 'uyari');
const durumu = (d: string) => okunan.satirlar.filter((s) => s.degerler.status === d);
const supheliler = durumu('şüpheli');
const taslaklar = durumu('taslak');
const yuklenebilir = yuklenebilirSatirlar(okunan.satirlar, bulgular);

const yaz = (b: Bulgu) =>
  console.log(`  satır ${b.satir}${b.id ? ` (${b.id})` : ''} · ${b.alan}: ${b.mesaj}`);

console.log(`Dosya: ${relative(process.cwd(), dosya) || dosya}`);
console.log(`Satır: ${okunan.satirlar.length}\n`);

if (hatalar.length) {
  console.log(`HATALAR (${hatalar.length})`);
  hatalar.forEach(yaz);
  console.log('');
}
if (uyarilar.length) {
  console.log(`UYARILAR (${uyarilar.length})`);
  uyarilar.forEach(yaz);
  console.log('');
}
if (supheliler.length) {
  console.log(`ŞÜPHELİ SATIRLAR (${supheliler.length}) — veri tabanına girmez`);
  supheliler.forEach((s) =>
    console.log(`  satır ${s.satirNo} (${s.degerler.id}): ${s.degerler.notes}`),
  );
  console.log('');
}
if (taslaklar.length) {
  console.log(`TASLAK SATIRLAR (${taslaklar.length}) — veri tabanına girmez`);
  taslaklar.forEach((s) => console.log(`  satır ${s.satirNo} (${s.degerler.id})`));
  console.log('');
}

console.log(
  `Özet: ${hatalar.length} hata, ${uyarilar.length} uyarı, ${supheliler.length} şüpheli, ` +
    `${taslaklar.length} taslak, ${yuklenebilir.length} satır veri tabanına girebilir.`,
);
process.exit(hatalar.length > 0 ? 1 : 0);
