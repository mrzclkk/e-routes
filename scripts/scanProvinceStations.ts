/**
 * Bakım script'i — TomTom'dan illerin istasyonlarını kapsamlı biçimde tarar,
 * Firestore'a yazar (`provinceStations/{il}`). Uygulamanın PARÇASI DEĞİL;
 * elle, Firebase Admin SDK ile çalışır. Kararlar.md → "İl/ilçe bölge araması".
 *
 * NEDEN: `src/services/regionSearch.ts` (uygulama içi, canlı) her il görünümü
 * için en fazla 3×3=9 hücre arıyor — anlık, ama büyük illerde eksik kalıyor.
 * Bu script aynı ili ÇOK DAHA SIK bir ızgarayla (en fazla 32 km aralıkla,
 * pratikte neredeyse boşluksuz) bir kerelik tarar; sonucu Firestore'a yazınca
 * uygulama artık TomTom'a hiç gitmeden, tam kapsamlı listeyi okur.
 *
 * ÇALIŞTIRMA:
 *   node --env-file=.env --import tsx scripts/scanProvinceStations.ts
 *   node --env-file=.env --import tsx scripts/scanProvinceStations.ts --il=Konya   (tek il)
 *   node --env-file=.env --import tsx scripts/scanProvinceStations.ts --force      (var olanı da yeniden tara)
 *   node --env-file=.env --import tsx scripts/scanProvinceStations.ts --redo       (--force + bugün taranmış olanı da tekrar tara)
 *
 * KOTA: TomTom ücretsiz katman günde 2500 istek veriyor (kararlar.md). Bu
 * script kendi isteklerini sayıp `MAX_REQUESTS_PER_RUN`'a (1800, pay bırakır)
 * yaklaşınca duruyor. Firestore'da zaten taranmış iller ATLANIYOR (idempotent),
 * yani script'i birkaç gün üst üste çalıştırıp 81 ili tamamlamak güvenli.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { provinceForPoint, TURKEY_PROVINCES, type Province } from '../src/data/turkeyProvinces';
import { mergeNearDuplicates } from './stationDedup';
import { readProvince, writeProvince } from './provinceStore';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Firebase Admin ──────────────────────────────────────────────────────

const serviceAccountPath = join(__dirname, '.credentials', 'firebase-adminsdk.json');
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

// ─── TomTom — src/services/providers/tomtom.ts ile AYNI TUTULMALI ──────
//
// Bu script Expo çalışma zamanı dışında (düz Node) çalışıyor; `tomtom.ts`
// `@/config/env` üzerinden `expo-constants` içe aktarıyor, o da Expo
// olmadan çalışmaz. Bu yüzden ayrıştırma mantığı burada yinelendi.

const TOMTOM_BASE = 'https://api.tomtom.com/search/2';
const EV_CATEGORY = 7309;
const TOMTOM_MAX_RESULTS = 100;

type ConnectorType = 'Type 1' | 'Type 2' | 'CCS2' | 'CHAdeMO' | 'Tesla';

const CONNECTOR_MAP: Record<string, ConnectorType | 'other'> = {
  IEC62196Type2Outlet: 'Type 2',
  IEC62196Type2CableAttached: 'Type 2',
  IEC62196Type2CCS: 'CCS2',
  Chademo: 'CHAdeMO',
  IEC62196Type1: 'Type 1',
  IEC62196Type1CCS: 'other',
  Tesla: 'Tesla',
};
const DC_TYPES = new Set<ConnectorType | 'other'>(['CCS2', 'CHAdeMO', 'Tesla']);

interface TomTomConnector {
  connectorType?: string;
  ratedPowerKW?: number;
}
interface TomTomResult {
  id?: string;
  poi?: { name?: string; brands?: { name?: string }[] };
  address?: { municipality?: string; localName?: string; freeformAddress?: string };
  position?: { lat?: number; lon?: number };
  chargingPark?: { connectors?: TomTomConnector[] };
  dataSources?: { chargingAvailability?: { id?: string } };
}

interface StationConnector {
  type: ConnectorType | 'other';
  powerKw: number | null;
  count: number;
}

/** Firestore'a yazılan istasyon şekli — `src/types/station.ts`'teki `Station` ile aynı alanlar. */
interface StoredStation {
  id: string;
  source: 'tomtom';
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
  /** EPDK halka açık/özel — applyEpdkAccess.ts işliyor, tarama sadece koruyor. */
  access?: string;
}

function toConnectors(raw: TomTomConnector[]): StationConnector[] {
  const groups = new Map<string, StationConnector>();
  for (const item of raw) {
    const type = CONNECTOR_MAP[item.connectorType ?? ''] ?? 'other';
    const powerKw = typeof item.ratedPowerKW === 'number' ? item.ratedPowerKW : null;
    const key = `${type}|${powerKw ?? '?'}`;
    const existing = groups.get(key);
    if (existing) existing.count += 1;
    else groups.set(key, { type, powerKw, count: 1 });
  }
  return [...groups.values()].sort((a, b) => (b.powerKw ?? 0) - (a.powerKw ?? 0));
}

function toCurrentType(connectors: StationConnector[]): 'ac' | 'dc' | 'unknown' {
  if (connectors.length === 0) return 'unknown';
  return connectors.some((c) => DC_TYPES.has(c.type)) ? 'dc' : 'ac';
}

function toStation(result: TomTomResult): StoredStation | null {
  const lat = result.position?.lat;
  const lon = result.position?.lon;
  const sourceId = result.id;
  if (typeof lat !== 'number' || typeof lon !== 'number' || !sourceId) return null;

  const connectors = toConnectors(result.chargingPark?.connectors ?? []);
  const powers = connectors.map((c) => c.powerKw).filter((p): p is number => p !== null);

  return {
    id: `tomtom:${sourceId}`,
    source: 'tomtom',
    sourceId,
    name: result.poi?.name?.trim() || 'Şarj istasyonu',
    coords: { latitude: lat, longitude: lon },
    connectors,
    connectorCount: connectors.reduce((sum, c) => sum + c.count, 0),
    maxPowerKw: powers.length > 0 ? Math.max(...powers) : null,
    currentType: toCurrentType(connectors),
    operator: result.poi?.brands?.[0]?.name ?? null,
    price: null,
    address: result.address?.freeformAddress ?? null,
    town: result.address?.localName ?? null,
    province: result.address?.municipality ?? null,
    availability: 'unknown',
    availabilityId: result.dataSources?.chargingAvailability?.id ?? null,
  };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const DUNYA_YARICAPI_M = 6_371_000;
function distanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.latitude * Math.PI) / 180) *
      Math.cos((b.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * DUNYA_YARICAPI_M * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}

/** `scanGoogleStations.ts` ile aynı eşik — aynı fiziksel istasyonun iki
 *  sağlayıcıdaki koordinat farkının kaba üst sınırı. */
const GOOGLE_DEDUP_M = 120;

let tomtomRequestCount = 0;

async function tomtomSearch(
  key: string,
  center: { latitude: number; longitude: number },
  radiusMeters: number,
): Promise<TomTomResult[]> {
  tomtomRequestCount += 1;
  const url =
    `${TOMTOM_BASE}/nearbySearch/.json?key=${encodeURIComponent(key)}` +
    `&lat=${center.latitude}&lon=${center.longitude}` +
    `&radius=${Math.round(radiusMeters)}` +
    `&categorySet=${EV_CATEGORY}&limit=${TOMTOM_MAX_RESULTS}`;

  // TomTom günlük kotanın çok altında bile saniyelik hız sınırına takılıyor
  // (429) — ardışık hücreler arada beklemeden gidince. Kota tükenmesi değil,
  // hız sınırı olduğu için burada yeniden deneniyor (üstel bekleme ile);
  // ana döngüdeki HATA yakalama sadece kalıcı hatalar için kalıyor.
  for (let deneme = 0; deneme < 5; deneme += 1) {
    const response = await fetch(url);
    if (response.ok) {
      const body = (await response.json()) as { results?: TomTomResult[] };
      return body.results ?? [];
    }
    if (response.status === 429 && deneme < 4) {
      await sleep(1000 * 2 ** deneme);
      continue;
    }
    throw new Error(`TomTom HTTP ${response.status}`);
  }
  throw new Error('TomTom HTTP 429 (yeniden denemeler tükendi)');
}

// ─── Izgara — regionSearch.ts'in KAPSAMLI sürümü (hücre sayısı sınırsız) ──

const CELL_RADIUS_M = 25_000;
/** r√2 ≈ 35 km; aralığı bunun altında tutmak köşe boşluğu bırakmıyor. */
const CELL_SPACING_KM = 32;
const KM_PER_DEGREE_LAT = 111;
const M_PER_DEGREE_LAT = 111_000;

/**
 * Bir daire 100 sonuç tavanına çarpınca (yani kırpılmışsa) kaç kez daha küçük
 * dairelere bölünebilir. 25 km → ~18.75 → 14 → 10.5 → 7.9 km. İstanbul
 * Kadıköy/Üsküdar veya Ankara Çankaya gibi ilçelerde tek daire de, tek
 * seferlik çeyrek bölme de 100'e çarpıp eksik liste bırakıyordu (EPDK halka
 * açık listesiyle karşılaştırıldı: İstanbul %50, Ankara %73 kapsanmış).
 */
const MAX_SPLIT_DEPTH = 4;
/** Bu yarıçapın altında 100'e çarpsa bile bölmüyoruz — o yoğunluk gerçekçi değil. */
const MIN_CELL_RADIUS_M = 4_000;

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

/**
 * Bir daireyi tarar; TomTom 100 sonuç tavanına çarptıysa (sonuç kırpılmış)
 * daireyi 4 alt daireye bölüp özyinelemeli iner (`MAX_SPLIT_DEPTH` /
 * `MIN_CELL_RADIUS_M` sınırına kadar). Alt daireler: yarıçapın 0.75'i,
 * merkezleri ana yarıçapın ±0.5'i kadar kaydırılmış — ana daireyi bol
 * örtüşmeyle kaplıyorlar (merkezde ve kenarda boşluk kalmıyor).
 */
async function collectCircle(
  key: string,
  center: { latitude: number; longitude: number },
  radiusMeters: number,
  depth: number,
  out: Map<string, StoredStation>,
): Promise<void> {
  await sleep(150);
  const sonuc = await tomtomSearch(key, center, radiusMeters);
  for (const r of sonuc) {
    const s = toStation(r);
    if (s) out.set(s.id, s);
  }

  const kirpildi = sonuc.length >= TOMTOM_MAX_RESULTS;
  if (!kirpildi || depth >= MAX_SPLIT_DEPTH || radiusMeters <= MIN_CELL_RADIUS_M) return;

  const altYaricap = radiusMeters * 0.75;
  const offLat = (radiusMeters * 0.5) / M_PER_DEGREE_LAT;
  const lonBozunma = Math.max(0.2, Math.cos((center.latitude * Math.PI) / 180));
  const offLon = offLat / lonBozunma;

  for (const [dLat, dLon] of [
    [offLat, offLon],
    [offLat, -offLon],
    [-offLat, offLon],
    [-offLat, -offLon],
  ] as const) {
    await collectCircle(
      key,
      { latitude: center.latitude + dLat, longitude: center.longitude + dLon },
      altYaricap,
      depth + 1,
      out,
    );
  }
}

async function scanProvince(key: string, province: Province): Promise<StoredStation[]> {
  const noktalar = provinceGrid(province);
  const benzersiz = new Map<string, StoredStation>();

  for (const nokta of noktalar) {
    await collectCircle(key, nokta, CELL_RADIUS_M, 0, benzersiz);
  }

  return [...benzersiz.values()];
}

// ─── Ana akış ────────────────────────────────────────────────────────────

const MAX_REQUESTS_PER_RUN = 1800;

async function main() {
  const args = process.argv.slice(2);
  // --redo: --force gibi ama "bugün zaten filtreli tarandı" atlamasını da
  // yok sayar. Kotası bitip yarım kalmış bir günü baştan taramak için.
  const redo = args.includes('--redo');
  const force = redo || args.includes('--force');
  const ilArg = args.find((a) => a.startsWith('--il='))?.split('=')[1];

  const key = process.env.EXPO_PUBLIC_TOMTOM_API_KEY;
  if (!key) throw new Error('EXPO_PUBLIC_TOMTOM_API_KEY .env dosyasında yok.');

  const provinces = ilArg ? TURKEY_PROVINCES.filter((p) => p.name === ilArg) : TURKEY_PROVINCES;
  if (ilArg && provinces.length === 0) throw new Error(`İl bulunamadı: ${ilArg}`);

  let tarandi = 0;
  let atlandi = 0;

  for (const province of provinces) {
    if (tomtomRequestCount >= MAX_REQUESTS_PER_RUN) {
      console.log(
        `\nGünlük istek sınırına yaklaşıldı (${tomtomRequestCount}/${MAX_REQUESTS_PER_RUN}). Duruluyor.`,
      );
      break;
    }

    // Var olan belgeyi (ve büyük illerde parçalarını) her durumda okuyoruz:
    // --force değilse atlamak için, --force ise içindeki (istek başına
    // ödenmiş) Google istasyonlarını korumak için.
    const mevcut = await readProvince(db, province.name);
    // `filteredAt` = bu ilin en son ne zaman "il-atamalı" (provinceForPoint
    // filtreli) taramadan geçtiği. --force bugün zaten filtreli taranmış bir
    // ili atlıyor: günlük istek sınırına takılan bir --force çalıştırması,
    // ertesi çalıştırmada baştan başlamak yerine kaldığı yerden devam etsin.
    // 30 gün sonraki tazeleme turunda `filteredAt` bugünden eski olacağı için
    // atlama devreye girmez, hepsi yeniden taranır.
    const filtreliBugun =
      !redo &&
      (mevcut.data?.filteredAt as Timestamp | undefined)?.toDate().toDateString() ===
        new Date().toDateString();
    if (mevcut.data && (!force || filtreliBugun)) {
      atlandi += 1;
      continue;
    }

    process.stdout.write(`${province.name}... `);
    try {
      const hamTomtom = await scanProvince(key, province);
      // Izgara kutuları bindiriyor: bu ilin taraması komşu illerin
      // istasyonlarını da döndürüyor. Yalnızca gerçekten bu ile ait olanları
      // yazıyoruz — yoksa aynı istasyon 3-4 il belgesine kopyalanıyor
      // (bkz. provinceForPoint açıklaması).
      const ileAit = hamTomtom.filter((s) => provinceForPoint(s.coords) === province.name);
      // Bindiren daireler aynı fiziksel istasyonu farklı id + birkaç metre
      // kaymış koordinatla döndürebiliyor; id farklı olduğu için üstteki
      // `Map<id>` dedup'ı yakalamıyor. Aynı işletmecinin 50 m içindekileri
      // tek kayda indiriyoruz (bkz. scripts/stationDedup.ts).
      const { kept: tomtom, removed: kopyaElenen } = mergeNearDuplicates(ileAit);

      // --force belgeyi baştan yazıyor; içindeki Google istasyonları
      // (scanGoogleStations.ts) kaybolmasın diye bu ile ait ve bir TomTom
      // istasyonuyla çakışmayanları geri koyuyoruz.
      const eskiGoogle = (mevcut.stations as StoredStation[]).filter(
        (s) =>
          (s.source as string) === 'google' &&
          // Bozuk bir kayıt (coords yok) tüm ilin taramasını çökertmesin.
          s.coords &&
          provinceForPoint(s.coords) === province.name &&
          !tomtom.some((t) => distanceMeters(s.coords, t.coords) < GOOGLE_DEDUP_M),
      );

      const meta: Record<string, unknown> = {
        fetchedAt: Timestamp.now(),
        // İl-atamalı taramadan geçtiğinin işareti — üstteki resume mantığı
        // ve "bu belge temiz mi" kontrolü buna bakıyor.
        filteredAt: Timestamp.now(),
      };
      const eskiGoogleZamani = mevcut.data?.googleEnrichedAt;
      if (eskiGoogle.length > 0 && eskiGoogleZamani) meta.googleEnrichedAt = eskiGoogleZamani;

      // `access` (EPDK halka açık/özel) ayrı bir script'le işleniyor
      // (applyEpdkAccess.ts). --force yeniden tarama, hâlâ var olan
      // istasyonların bu etiketini KORUYOR; yeni gelenler etiketsiz kalıp
      // sonraki eşleştirme turunda alıyor.
      const eskiAccess = new Map<string, string>();
      for (const s of mevcut.stations as StoredStation[]) {
        if (s.id && s.access) eskiAccess.set(s.id, s.access);
      }
      const eskiAccessZamani = mevcut.data?.accessTaggedAt;
      if (eskiAccessZamani) meta.accessTaggedAt = eskiAccessZamani;
      const hepsi = [...tomtom, ...eskiGoogle].map((s) => {
        const a = eskiAccess.get(s.id);
        return a ? { ...s, access: a } : s;
      });

      const { partCount } = await writeProvince(db, province.name, hepsi, meta);
      console.log(
        `${tomtom.length} TomTom` +
          (eskiGoogle.length ? ` + ${eskiGoogle.length} Google (korundu)` : '') +
          ` — ${hamTomtom.length - ileAit.length} komşu-il, ${kopyaElenen} yakın-kopya elendi` +
          (partCount ? ` — ${partCount} parçaya bölündü` : '') +
          ` (toplam istek: ${tomtomRequestCount})`,
      );
      tarandi += 1;
    } catch (hata) {
      console.log(`HATA: ${(hata as Error).message}`);
    }
  }

  console.log(
    `\nBitti. ${tarandi} il tarandı, ${atlandi} il zaten vardı (atlandı), ${provinces.length - tarandi - atlandi} il kaldı.`,
  );
  console.log(`Bu çalıştırmada ${tomtomRequestCount} TomTom isteği yapıldı.`);
}

main().then(
  () => process.exit(0),
  (hata) => {
    console.error(hata);
    process.exit(1);
  },
);
