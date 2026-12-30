/**
 * Bakım script'i — EPDK Şarj@TR'nin açık istasyon listesini indirip il il
 * Firestore'a yazar (`provinceStations/{il}`). Uygulamanın PARÇASI DEĞİL; elle,
 * Firebase Admin SDK ile çalışır.
 *
 * Tek istek bütün Türkiye'yi getiriyor. Servis sık indirmeye izin vermediği için
 * yanıt aynı gün içinde `scripts/.cache/` altından yeniden kullanılıyor.
 *
 * ÇALIŞTIRMA:
 *   npm run sync-epdk                      (yalnız rapor, hiçbir yere yazmaz)
 *   npm run sync-epdk -- --yaz             (Firestore'a yaz)
 *   npm run sync-epdk -- --yaz --il=Konya  (tek il)
 *   npm run sync-epdk -- --cikti=klasor    (il başına JSON; Firestore'suz deneme)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { request } from 'node:https';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { TURKEY_PROVINCES } from '../src/data/turkeyProvinces';
import { illereAyir, kaydiSadelestir, type EpdkKaydi } from './epdkStations';

const URL_ = 'https://apigateway.epdk.gov.tr/sarjIstasyonlari';
const CACHE_DIR = join(dirname(fileURLToPath(import.meta.url)), '.cache');
const ZAMAN_ASIMI_MS = 120_000;

/**
 * Bundan az istasyon gelirse yanıt eksik demektir (Aralık 2026: 17.408). Yazma
 * mevcut belgelerin yerine geçtiği için yarım listeyle canlı veriyi silmeyelim.
 */
const EN_AZ_ISTASYON = 12_000;

/** Servis GET isteğinde JSON gövde bekliyor; `fetch` buna izin vermiyor, o yüzden `https`. */
function indir(): Promise<string> {
  return new Promise((resolve, reject) => {
    const govde = '{}';
    const istek = request(
      URL_,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(govde),
        },
        timeout: ZAMAN_ASIMI_MS,
      },
      (yanit) => {
        const parcalar: Buffer[] = [];
        yanit.on('data', (p: Buffer) => parcalar.push(p));
        yanit.on('error', reject);
        yanit.on('end', () => {
          if (yanit.statusCode === 200) resolve(Buffer.concat(parcalar).toString('utf-8'));
          else reject(new Error(`EPDK isteği başarısız (HTTP ${yanit.statusCode})`));
        });
      },
    );
    istek.on('timeout', () => istek.destroy(new Error('EPDK yanıt vermedi (zaman aşımı).')));
    istek.on('error', reject);
    istek.end(govde);
  });
}

async function kayitlariGetir(): Promise<EpdkKaydi[]> {
  const gun = new Date().toISOString().slice(0, 10);
  const dosya = join(CACHE_DIR, `epdk-${gun}.json`);
  if (existsSync(dosya)) {
    console.log(`Bugünkü indirme kullanılıyor: ${dosya}`);
    return JSON.parse(readFileSync(dosya, 'utf-8')) as EpdkKaydi[];
  }
  console.log('EPDK listesi indiriliyor…');
  const yanit = JSON.parse(await indir()) as { data?: EpdkKaydi[] };
  if (!Array.isArray(yanit.data)) throw new Error('EPDK yanıtı beklenen biçimde değil.');
  const kayitlar = yanit.data.map(kaydiSadelestir);
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(dosya, JSON.stringify(kayitlar));
  return kayitlar;
}

async function firestoreaYaz(iller: ReturnType<typeof illereAyir>['iller'], hedef: string[]) {
  // Yalnız yazarken yükleniyor: rapor için servis hesabı gerekmesin.
  const { cert, initializeApp } = await import('firebase-admin/app');
  const { getFirestore, Timestamp } = await import('firebase-admin/firestore');
  const { writeProvince } = await import('./provinceStore');
  const { writeProvinceStationCounts } = await import('./writeProvinceStationCounts');

  const anahtar = join(dirname(CACHE_DIR), '.credentials', 'firebase-adminsdk.json');
  initializeApp({ credential: cert(JSON.parse(readFileSync(anahtar, 'utf-8'))) });
  const db = getFirestore();
  for (const il of hedef) {
    const stations = iller.get(il) ?? [];
    await writeProvince(db, il, stations, { source: 'epdk', fetchedAt: Timestamp.now() });
    console.log(`${il}: ${stations.length} istasyon yazıldı`);
  }
  await writeProvinceStationCounts(db);
}

async function main() {
  const args = process.argv.slice(2);
  const deger = (ad: string) => args.find((a) => a.startsWith(`--${ad}=`))?.split('=')[1];
  const ilArg = deger('il');
  const cikti = deger('cikti');

  const hedef = TURKEY_PROVINCES.map((p) => p.name).filter((ad) => !ilArg || ad === ilArg);
  if (hedef.length === 0) throw new Error(`İl bulunamadı: ${ilArg}`);

  const kayitlar = await kayitlariGetir();
  const { iller, elenen, toplam } = illereAyir(kayitlar);
  const ozel = [...iller.values()].flat().filter((s) => s.access === 'restricted').length;
  console.log(
    `${kayitlar.length} kayıt → ${toplam} istasyon (${toplam - ozel} halka açık, ${ozel} özel), ` +
      `${iller.size} il.`,
  );
  console.log('Elenen:', elenen);

  if (toplam < EN_AZ_ISTASYON) {
    throw new Error(`Yalnız ${toplam} istasyon geldi; yanıt eksik görünüyor, yazılmadı.`);
  }

  if (cikti) {
    mkdirSync(cikti, { recursive: true });
    for (const il of hedef) {
      writeFileSync(join(cikti, `${il}.json`), JSON.stringify(iller.get(il) ?? []));
    }
    console.log(`${hedef.length} il dosyası yazıldı: ${cikti}`);
  }

  if (args.includes('--yaz')) await firestoreaYaz(iller, hedef);
  else console.log('Firestore değişmedi. Yazmak için: --yaz');
}

main().then(
  () => process.exit(0),
  (hata) => {
    console.error(hata);
    process.exit(1);
  },
);
