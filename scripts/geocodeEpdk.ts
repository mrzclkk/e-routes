/**
 * EPDK "Şarj İstasyonları" listesindeki adresleri Google Geocoding ile
 * koordinata çevirir. Uygulamanın PARÇASI DEĞİL; elle çalışan tek seferlik
 * analiz aracı. Çıktısı `scripts/matchEpdk.ts`'e girdi.
 *
 * NEDEN: EPDK listesi her kayıt için "Halka Açık / Özel" diyor ama KOORDİNAT
 * YOK. Bu etiketi istasyonlarımıza taşımak için önce her satırı konuma
 * oturtmak, sonra en yakın DB istasyonuyla eşleştirmek gerekiyor.
 *
 * MALİYET: Google Geocoding "Essentials" — ayda ilk 10.000 çağrı ücretsiz,
 * sonrası $5/1.000. ~16.759 satır ≈ $33-34 (tek sefer). Sonuçlar
 * `scripts/.cache/epdk-geocoded.json`'a yazılıyor; tekrar çalıştırınca
 * önbellekten okunur, yeni satırlar geocode edilir (aylık tazeleme ~$0).
 *
 * ÇALIŞTIRMA:
 *   node --env-file=.env --import tsx scripts/geocodeEpdk.ts
 *   node --env-file=.env --import tsx scripts/geocodeEpdk.ts --il=Ankara
 *   node --env-file=.env --import tsx scripts/geocodeEpdk.ts --limit=50   (deneme)
 *
 * ÖN KOŞUL: `scripts/.data/epdk-stations.csv` (EPDK dosyası) +
 * `.env` → `GOOGLE_PLACES_API_KEY` (Geocoding API etkin, anahtar izinli).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CSV_PATH = join(__dirname, '.data', 'epdk-stations.csv');
const CACHE_DIR = join(__dirname, '.cache');
const CACHE_PATH = join(CACHE_DIR, 'epdk-geocoded.json');

/** Google Geocoding "Essentials" $5/1.000 (ilk 10k/ay ücretsiz). */
const COST_PER_CALL_USD = 0.005;
/** Bir hata döngüsü kotayı yakmasın — bu kadar API çağrısında duruyor. */
const MAX_CALLS = 18_000;
/** Aynı anda kaç istek. Google 50 QPS veriyor; nazik davranıyoruz. */
const CONCURRENCY = 8;

interface GeoResult {
  lat: number | null;
  lng: number | null;
  /** ROOFTOP | RANGE_INTERPOLATED | GEOMETRIC_CENTER | APPROXIMATE | (hata için status) */
  locationType: string;
  formatted: string;
}

// ─── CSV ─────────────────────────────────────────────────────────────────

/** Basit `;`-ayraçlı, tırnaksız CSV — EPDK dosyası bu biçimde (kontrol edildi). */
function parseCsv(text: string): string[][] {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.length > 0)
    .map((l) => l.split(';'));
}

export interface EpdkCsvRow {
  srjNo: string;
  name: string;
  hizmet: string; // "Halka Açık" | "Özel"
  marka: string;
  adres: string;
  ilce: string;
  il: string;
  socketCount: number;
  maxPowerKw: number;
}

function toRow(cols: string[]): EpdkCsvRow | null {
  if (cols.length < 14 || !cols[0]) return null;
  const num = (s: string) => Number(s.replace(/\./g, '').replace(',', '.')) || 0;
  return {
    srjNo: cols[0].trim(),
    name: cols[1].trim(),
    hizmet: cols[2].trim(),
    marka: cols[3].trim(),
    adres: cols[6].trim(),
    ilce: cols[7].trim(),
    il: cols[8].trim(),
    socketCount: num(cols[9]),
    maxPowerKw: num(cols[13]),
  };
}

// ─── Geocode ─────────────────────────────────────────────────────────────

/** Kısa/sokaksız adreslerde istasyon adını öne ekliyoruz — Google mekânı bulabilsin. */
function buildQuery(r: EpdkCsvRow): string {
  const sokakVar = /sokak|sokağı|cadde|caddesi|bulvar|\bno[:. ]?\d/i.test(r.adres);
  const taban = sokakVar ? r.adres : `${r.name}, ${r.adres}`;
  return taban.replace(/\s*\/\s*/g, ', ');
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Tek adres. `REQUEST_DENIED` ve `OVER_QUERY_LIMIT` geçici olabiliyor
 * (Google API/anahtar izni yeni verildiyse edge node'lara yayılması dakikalar
 * sürüyor; 5 istekten 1'i takılıyor) — üstel beklemeyle 4 kez deneniyor.
 * Kalıcıysa yine de fırlatıyor; ana döngü ard arda kaç kez patladığına bakıp
 * gerçek yapılandırma hatasını ayırt ediyor.
 */
async function geocode(key: string, query: string): Promise<GeoResult> {
  const url =
    `https://maps.googleapis.com/maps/api/geocode/json?` +
    `address=${encodeURIComponent(query)}` +
    `&region=tr&components=country:TR&key=${encodeURIComponent(key)}`;

  for (let deneme = 0; deneme < 4; deneme += 1) {
    const res = await fetch(url);
    const body = (await res.json()) as {
      status: string;
      results?: {
        formatted_address?: string;
        geometry?: { location?: { lat?: number; lng?: number }; location_type?: string };
      }[];
      error_message?: string;
    };
    if (body.status === 'OK' && body.results && body.results[0]) {
      const g = body.results[0];
      return {
        lat: g.geometry?.location?.lat ?? null,
        lng: g.geometry?.location?.lng ?? null,
        locationType: g.geometry?.location_type ?? 'UNKNOWN',
        formatted: g.formatted_address ?? '',
      };
    }
    if (body.status === 'ZERO_RESULTS') {
      return { lat: null, lng: null, locationType: 'ZERO_RESULTS', formatted: '' };
    }
    if ((body.status === 'REQUEST_DENIED' || body.status === 'OVER_QUERY_LIMIT') && deneme < 3) {
      await sleep(1500 * 2 ** deneme);
      continue;
    }
    throw new Error(`Geocoding ${body.status}: ${body.error_message ?? ''}`);
  }
  throw new Error('Geocoding: yeniden denemeler tükendi');
}

// ─── Ana akış ────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const ilArg = args.find((a) => a.startsWith('--il='))?.split('=')[1];
  const limitArg = Number(args.find((a) => a.startsWith('--limit='))?.split('=')[1]) || 0;

  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error('GOOGLE_PLACES_API_KEY .env dosyasında yok.');
  if (!existsSync(CSV_PATH)) throw new Error(`Bulunamadı: ${CSV_PATH}`);

  const rows = parseCsv(readFileSync(CSV_PATH, 'utf-8'))
    .slice(1)
    .map(toRow)
    .filter((r): r is EpdkCsvRow => r !== null)
    .filter((r) => !ilArg || r.il.toLocaleLowerCase('tr') === ilArg.toLocaleLowerCase('tr'));
  const hedef = limitArg ? rows.slice(0, limitArg) : rows;

  mkdirSync(CACHE_DIR, { recursive: true });
  const cache: Record<string, GeoResult> = existsSync(CACHE_PATH)
    ? JSON.parse(readFileSync(CACHE_PATH, 'utf-8'))
    : {};

  const yapilacak = hedef.filter((r) => !cache[r.srjNo]);
  console.log(
    `${hedef.length} satır (${ilArg ?? '81 il'}), ${hedef.length - yapilacak.length} önbellekte, ` +
      `${yapilacak.length} geocode edilecek (~$${(yapilacak.length * COST_PER_CALL_USD).toFixed(2)}).`,
  );

  let cagri = 0;
  let hata = 0;
  let ardArdaHata = 0;
  const flush = () => writeFileSync(CACHE_PATH, JSON.stringify(cache));

  for (let i = 0; i < yapilacak.length; i += CONCURRENCY) {
    if (cagri >= MAX_CALLS) {
      console.log(`\nAPI çağrı sınırına ulaşıldı (${cagri}/${MAX_CALLS}). Duruluyor.`);
      break;
    }
    const dilim = yapilacak.slice(i, i + CONCURRENCY);
    await Promise.all(
      dilim.map(async (r) => {
        try {
          cache[r.srjNo] = await geocode(key, buildQuery(r));
          ardArdaHata = 0;
        } catch (e) {
          hata += 1;
          ardArdaHata += 1;
          const msg = (e as Error).message;
          cache[r.srjNo] = {
            lat: null,
            lng: null,
            locationType: 'ERROR',
            formatted: msg.slice(0, 80),
          };
          // Tek tük REQUEST_DENIED yayılma gecikmesidir (geocode() zaten
          // yeniden deniyor). Ama ART ARDA çok patlıyorsa yapılandırma
          // gerçekten bozuk — kotayı yakmadan dur.
          if (ardArdaHata >= 24) {
            console.error(`\nKRİTİK: ${ardArdaHata} ard arda hata. Son: ${msg}\nDuruluyor.`);
            flush();
            process.exit(1);
          }
        }
        cagri += 1;
      }),
    );
    if (i % (CONCURRENCY * 25) === 0) {
      flush();
      process.stdout.write(
        `\r  ${i + dilim.length}/${yapilacak.length}  (~$${(cagri * COST_PER_CALL_USD).toFixed(2)}, ${hata} hata)   `,
      );
    }
  }
  flush();

  const tumu = hedef.map((r) => cache[r.srjNo]).filter(Boolean);
  const byType: Record<string, number> = {};
  for (const g of tumu) byType[g.locationType] = (byType[g.locationType] ?? 0) + 1;
  console.log(
    `\n\nBitti. Bu çalıştırmada ${cagri} API çağrısı (~$${(cagri * COST_PER_CALL_USD).toFixed(2)}), ${hata} hata.`,
  );
  console.log('Kesinlik dağılımı:', byType);
  console.log(`Önbellek: ${CACHE_PATH}`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
