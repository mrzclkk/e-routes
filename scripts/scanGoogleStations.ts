/**
 * Bakım script'i — Google Places API'de olup TomTom'da OLMAYAN istasyonları
 * bulur, `provinceStations/{il}` önbelleğine ekler. Uygulamanın PARÇASI
 * DEĞİL; elle, Firebase Admin SDK ile çalışır. `scripts/scanProvinceStations.ts`
 * ile aynı desen — bkz. kararlar.md → "Google — il önbelleği zenginleştirme".
 *
 * NEDEN AYRI SCRIPT (canlı arama değil): kullanıcı yalnızca konum verisi
 * istedi, sürekli Google'a giden bir üçüncü canlı sağlayıcı istemedi.
 * Google Places API (New) Nearby Search Pro katmanı $32/1000 istek — bu
 * script her ili BİR KEZ tarar, sonucu Firestore'a yazar; uygulama hiçbir
 * zaman Google'a istek atmaz.
 *
 * NEDEN SADECE KONUM/İSİM: soket/güç/adres gibi ayrıntılar Google'da daha
 * pahalı alan gruplarına (Enterprise, Enterprise+Atmosphere) giriyor.
 * Kullanıcı yalnızca "TomTom'da olmayan istasyon konumlarını" istedi, o
 * yüzden field mask en ucuz (Pro) katmanda kalacak şekilde
 * `id,displayName,location` ile sınırlı tutuldu.
 *
 * ÇALIŞTIRMA:
 *   node --env-file=.env --import tsx scripts/scanGoogleStations.ts
 *   node --env-file=.env --import tsx scripts/scanGoogleStations.ts --il=Konya
 *   node --env-file=.env --import tsx scripts/scanGoogleStations.ts --force   (google katmanını yeniden tara)
 *
 * ÖN KOŞUL: il, `scanProvinceStations.ts` ile ÖNCE TomTom taramasından
 * geçmiş olmalı — dedup (TomTom'da var mı) o veriye bakarak yapılıyor.
 * TomTom'u hiç taranmamış bir il sessizce atlanıyor.
 *
 * MALİYET FRENİ: `MAX_REQUESTS_PER_RUN` (500) — Google'ın günlük ücretsiz
 * kotası yok, her istek ücretli. Script kendi isteklerini sayıp bu sınıra
 * yaklaşınca duruyor ve o ana kadarki tahmini maliyeti yazdırıyor.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { provinceForPoint, TURKEY_PROVINCES, type Province } from '../src/data/turkeyProvinces';
import { readProvince, writeProvince } from './provinceStore';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Firebase Admin ──────────────────────────────────────────────────────

const serviceAccountPath = join(__dirname, '.credentials', 'firebase-adminsdk.json');
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

// ─── Ortak tipler — scanProvinceStations.ts'teki StoredStation ile AYNI ──

type ConnectorType = 'Type 1' | 'Type 2' | 'CCS2' | 'CHAdeMO' | 'Tesla';

interface StationConnector {
  type: ConnectorType | 'other';
  powerKw: number | null;
  count: number;
}

interface StoredStation {
  id: string;
  source: 'tomtom' | 'google';
  sourceId: string;
  name: string;
  coords: { latitude: number; longitude: number };
  connectors: StationConnector[];
  connectorCount: number;
  maxPowerKw: number | null;
  currentType: 'ac' | 'dc' | 'unknown';
  operator: string | null;
  price: string | null;
  address: string | null;
  town: string | null;
  province: string | null;
  availability: 'unknown';
  availabilityId: string | null;
}

// ─── Coğrafi yardımcı — src/utils/geo.ts'in aynısı, script Node'da yalın
// çalıştığı için (path alias çözülmüyor, bkz. scanProvinceStations.ts'in
// aynı gerekçesi) burada yinelendi. ──────────────────────────────────────

const DUNYA_YARICAPI_M = 6_371_000;
const radyan = (derece: number) => (derece * Math.PI) / 180;

function distanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const enlemFarki = radyan(b.latitude - a.latitude);
  const boylamFarki = radyan(b.longitude - a.longitude);
  const h =
    Math.sin(enlemFarki / 2) ** 2 +
    Math.cos(radyan(a.latitude)) * Math.cos(radyan(b.latitude)) * Math.sin(boylamFarki / 2) ** 2;
  return 2 * DUNYA_YARICAPI_M * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}

// ─── Google Places API (New) — Nearby Search ────────────────────────────

const PLACES_BASE = 'https://places.googleapis.com/v1/places:searchNearby';
// En ucuz katmanda kalmak için yalnızca kimlik/isim/konum istiyoruz.
const FIELD_MASK = 'places.id,places.displayName,places.location';

interface GooglePlace {
  id?: string;
  displayName?: { text?: string };
  location?: { latitude?: number; longitude?: number };
}

let googleRequestCount = 0;

async function googleNearbySearch(
  key: string,
  center: { latitude: number; longitude: number },
  radiusMeters: number,
): Promise<GooglePlace[]> {
  googleRequestCount += 1;
  const response = await fetch(PLACES_BASE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': FIELD_MASK,
    },
    body: JSON.stringify({
      includedTypes: ['electric_vehicle_charging_station'],
      maxResultCount: 20,
      locationRestriction: {
        circle: { center, radius: Math.round(radiusMeters) },
      },
    }),
  });
  if (!response.ok) {
    throw new Error(`Google Places HTTP ${response.status}: ${await response.text()}`);
  }
  const body = (await response.json()) as { places?: GooglePlace[] };
  return body.places ?? [];
}

function toStation(place: GooglePlace): StoredStation | null {
  const lat = place.location?.latitude;
  const lon = place.location?.longitude;
  if (typeof lat !== 'number' || typeof lon !== 'number' || !place.id) return null;

  return {
    id: `google:${place.id}`,
    source: 'google',
    sourceId: place.id,
    name: place.displayName?.text?.trim() || 'Şarj istasyonu',
    coords: { latitude: lat, longitude: lon },
    // Bilinçli boş: bu kaynak yalnızca konum dolduruyor, bkz. dosya başı.
    connectors: [],
    connectorCount: 0,
    maxPowerKw: null,
    currentType: 'unknown',
    operator: null,
    price: null,
    address: null,
    town: null,
    province: null,
    availability: 'unknown',
    availabilityId: null,
  };
}

// ─── Izgara — scanProvinceStations.ts ile AYNI (32 km aralık) ──────────

const CELL_RADIUS_M = 25_000;
const CELL_SPACING_KM = 32;
const KM_PER_DEGREE_LAT = 111;

function provinceGrid(province: Province): { latitude: number; longitude: number }[] {
  const { north, south, east, west } = province.boundingBox;
  const heightKm = (north - south) * KM_PER_DEGREE_LAT;
  const ortalamaEnlemRad = ((north + south) / 2) * (Math.PI / 180);
  const widthKm = (east - west) * KM_PER_DEGREE_LAT * Math.cos(ortalamaEnlemRad);

  const satir = Math.max(1, Math.ceil(heightKm / CELL_SPACING_KM));
  const sutun = Math.max(1, Math.ceil(widthKm / CELL_SPACING_KM));

  const noktalar: { latitude: number; longitude: number }[] = [];
  for (let i = 0; i < satir; i += 1) {
    for (let j = 0; j < sutun; j += 1) {
      noktalar.push({
        latitude: north - ((i + 0.5) / satir) * (north - south),
        longitude: west + ((j + 0.5) / sutun) * (east - west),
      });
    }
  }
  return noktalar;
}

async function scanProvinceGoogle(key: string, province: Province): Promise<StoredStation[]> {
  const noktalar = provinceGrid(province);
  const benzersiz = new Map<string, StoredStation>();

  for (const nokta of noktalar) {
    const sonuc = await googleNearbySearch(key, nokta, CELL_RADIUS_M);
    for (const p of sonuc) {
      const s = toStation(p);
      if (s) benzersiz.set(s.id, s);
    }
  }

  return [...benzersiz.values()];
}

// ─── Dedup — TomTom'da zaten var mı? ─────────────────────────────────────

/**
 * İki farklı sağlayıcının AYNI fiziksel istasyonu ne kadar farklı
 * koordinatla bildirebileceğinin kaba üst sınırı (bina/otopark girişi
 * farkı gibi). Bunun altındakiler "zaten TomTom'da var" sayılıp atlanıyor.
 */
const DEDUP_THRESHOLD_M = 120;

function isCoveredByTomTom(google: StoredStation, tomtomStations: StoredStation[]): boolean {
  return tomtomStations.some((t) => distanceMeters(google.coords, t.coords) < DEDUP_THRESHOLD_M);
}

// ─── Ana akış ────────────────────────────────────────────────────────────

const MAX_REQUESTS_PER_RUN = 500;
const COST_PER_REQUEST_USD = 0.032; // Nearby Search Pro, $32/1000 (bkz. dosya başı)

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const ilArg = args.find((a) => a.startsWith('--il='))?.split('=')[1];

  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error('GOOGLE_PLACES_API_KEY .env dosyasında yok.');

  const provinces = ilArg ? TURKEY_PROVINCES.filter((p) => p.name === ilArg) : TURKEY_PROVINCES;
  if (ilArg && provinces.length === 0) throw new Error(`İl bulunamadı: ${ilArg}`);

  let tarandi = 0;
  let atlandiTomtomYok = 0;
  let atlandiZatenVar = 0;
  let toplamEklenen = 0;

  for (const province of provinces) {
    if (googleRequestCount >= MAX_REQUESTS_PER_RUN) {
      console.log(
        `\nİstek sınırına yaklaşıldı (${googleRequestCount}/${MAX_REQUESTS_PER_RUN}). Duruluyor.`,
      );
      break;
    }

    const belge = await readProvince(db, province.name);
    if (!belge.data || belge.stations.length === 0) {
      atlandiTomtomYok += 1;
      continue;
    }

    const tumIstasyonlar = belge.stations as StoredStation[];
    const tomtomIstasyonlar = tumIstasyonlar.filter((s) => s.source !== 'google');
    const zatenZenginlestirildi = tumIstasyonlar.some((s) => s.source === 'google');

    if (zatenZenginlestirildi && !force) {
      atlandiZatenVar += 1;
      continue;
    }

    process.stdout.write(`${province.name}... `);
    try {
      const googleIstasyonlari = await scanProvinceGoogle(key, province);
      const yeniOlanlar = googleIstasyonlari.filter(
        // Izgara kutuları bindiriyor: yalnızca gerçekten bu ile ait olan ve
        // TomTom'da henüz olmayan istasyonları ekliyoruz (bkz. provinceForPoint).
        (g) =>
          provinceForPoint(g.coords) === province.name && !isCoveredByTomTom(g, tomtomIstasyonlar),
      );

      // Ana belgedeki diğer alanları (fetchedAt/filteredAt/dedupedAt) koru;
      // yalnızca stations + googleEnrichedAt güncelleniyor. Büyük illerde
      // writeProvince gerekirse parçalara bölüyor.
      const { province: _p, stations: _s, partCount: _pc, ...digerAlanlar } = belge.data;
      await writeProvince(db, province.name, [...tomtomIstasyonlar, ...yeniOlanlar], {
        ...digerAlanlar,
        googleEnrichedAt: Timestamp.now(),
      });

      console.log(
        `${googleIstasyonlari.length} Google sonucu, ${yeniOlanlar.length} yeni ` +
          `(toplam istek: ${googleRequestCount})`,
      );
      tarandi += 1;
      toplamEklenen += yeniOlanlar.length;
    } catch (hata) {
      console.log(`HATA: ${(hata as Error).message}`);
    }
  }

  console.log(
    `\nBitti. ${tarandi} il tarandı, ${toplamEklenen} yeni istasyon eklendi. ` +
      `${atlandiTomtomYok} il TomTom taraması olmadığı için atlandı, ` +
      `${atlandiZatenVar} il zaten zenginleştirilmişti (atlandı).`,
  );
  console.log(
    `Bu çalıştırmada ${googleRequestCount} Google isteği yapıldı ` +
      `(~$${(googleRequestCount * COST_PER_REQUEST_USD).toFixed(2)}).`,
  );
}

main().then(
  () => process.exit(0),
  (hata) => {
    console.error(hata);
    process.exit(1);
  },
);
