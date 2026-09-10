import { UserError } from '@/services/errors';
import * as ocm from '@/services/providers/openChargeMap';
import * as tomtom from '@/services/providers/tomtom';
import { distanceMeters } from '@/utils/geo';
import type { Coords, Station, StationAvailabilitySummary } from '@/types';

/**
 * Şarj istasyonu arama — ekranların gördüğü tek kapı.
 *
 * Üç iş yapıyor: kaynak seçimi (TomTom birincil, OCM yedek), geniş alanları
 * hücrelere bölme, ve önbellek. Hepsinin ortak amacı aynı: kotayı korurken
 * kullanıcıya dolu bir harita göstermek.
 *
 * **Önbellek yalnızca OCM kaynaklı sonuçlar için.** TomTom'un kullanım
 * şartları (Madde 11.4) sonuçların yalnızca cevapta cache-control başlığı
 * VARSA önbelleklenmesine izin veriyor; TomTom'un Search API'si bu başlığı
 * hiç göndermiyor (2026-09-10'da canlı test edildi). Yani TomTom'dan gelen
 * sonuçları önbelleklemek şartlara aykırı — `loadStations` bu yüzden
 * `cacheable` bayrağıyla kaynağı işaretliyor, `searchStations` yalnızca
 * `cacheable: true` (OCM) olan sonucu `cache`'e yazıyor.
 *
 * BU DÜZELTME YALNIZ BU DOSYANIN 10 DK'LIK CANLI ÖNBELLEĞİNİ KAPSIYOR — asıl
 * istasyon verisinin geldiği `provinceStations` (Firestore, ~30 günde bir
 * taranıp TÜM kullanıcılara servis ediliyor) ayrı ve çok daha büyük bir açık
 * soru; Madde 11.4'ün "çoklu kullanıcıya servis için önbellek yasak" cümlesine
 * aykırı görünüyor. S7 bu yüzden HÂLÂ AÇIK — bkz. kararlar.md → "S7".
 */

/**
 * Bundan geniş bir alan için arama yapmıyoruz.
 *
 * Sebep hem kota hem anlam: 50 km'lik bir çerçevede yüzlerce pin çizmek
 * haritayı okunmaz yapıyor, üstelik TomTom'un 100 sonuç sınırı yüzünden zaten
 * eksik bir liste gösterilecekti. Kullanıcıdan yakınlaşmasını istemek daha
 * dürüst.
 */
export const MAX_SEARCH_RADIUS_M = 25_000;

/** Önbellek ömrü (yalnızca OCM kaynaklı sonuçlar). İstasyon listesi hızlı değişen bir veri değil. */
const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Günlük istek bütçesi (TomTom'un ücretsiz kotası 2500/gün).
 *
 * Sınıra gelince TomTom'u kapatıp OCM'e düşüyoruz — uygulama çalışmaya devam
 * ediyor, sadece daha az istasyon gösteriyor. Bu sayaç bellekte; uygulama
 * yeniden başlarsa sıfırlanır. Amaç faturayı garanti etmek değil, hatalı bir
 * döngünün kotayı bir günde yakmasını engellemek.
 */
const DAILY_BUDGET = 2000;

interface CacheEntry {
  stations: Station[];
  at: number;
}

const cache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<Station[]>>();
const MAX_CACHE_ENTRIES = 200;

let requestCount = 0;
let budgetDay = new Date().toDateString();

function withinBudget(cost: number): boolean {
  const today = new Date().toDateString();
  if (today !== budgetDay) {
    budgetDay = today;
    requestCount = 0;
  }
  return requestCount + cost <= DAILY_BUDGET;
}

/**
 * Aynı sorgu aynı anahtarı alır. Merkez/yarıçap yuvarlanırsa küçük aramalarda
 * komşu bölgenin eksik listesi gösterilir. İstek sıklığını hook'lar sınırlar.
 */
function cacheKey(center: Coords, radiusMeters: number): string {
  return `${center.latitude},${center.longitude},${radiusMeters}`;
}

function dedupe(stations: Station[]): Station[] {
  const byId = new Map<string, Station>();
  for (const station of stations) byId.set(station.id, station);
  return [...byId.values()];
}

/**
 * Merkezi dört çeyreğe bölüp her birini ayrı sorgular.
 *
 * TomTom 100 sonuçta tavana çarpıyor ve sayfalama yok (`ofs` boş dönüyor),
 * yani "daha fazlasını ver" diyemiyoruz. Tek çare aynı alanı daha küçük
 * parçalar hâlinde sormak. Bir kez bölüyoruz: dört istek, sekiz değil.
 */
async function searchQuadrants(center: Coords, radiusMeters: number): Promise<Station[]> {
  const half = radiusMeters / 2;
  // 1 derece enlem ≈ 111 km. Boylamda enleme göre daralıyor.
  const dLat = half / 111_000;
  const dLon = half / (111_000 * Math.cos((center.latitude * Math.PI) / 180));

  const centers: Coords[] = [
    { latitude: center.latitude + dLat, longitude: center.longitude + dLon },
    { latitude: center.latitude + dLat, longitude: center.longitude - dLon },
    { latitude: center.latitude - dLat, longitude: center.longitude + dLon },
    { latitude: center.latitude - dLat, longitude: center.longitude - dLon },
  ];

  requestCount += centers.length;
  const results = await Promise.all(
    // Biri patlarsa diğerlerini kaybetmiyoruz: kısmi liste, boş listeden iyi.
    centers.map((c) => tomtom.searchStations(c, half * Math.SQRT2).catch(() => [] as Station[])),
  );
  return dedupe(results.flat());
}

/**
 * Bir noktanın çevresindeki istasyonlar.
 *
 * Alan çok genişse boş liste döner (`MAX_SEARCH_RADIUS_M`); çağıran taraf
 * kullanıcıya "yakınlaş" demeli.
 */
export async function searchStations(center: Coords, radiusMeters: number): Promise<Station[]> {
  if (
    !Number.isFinite(radiusMeters) ||
    radiusMeters <= 0 ||
    !Number.isFinite(center.latitude) ||
    Math.abs(center.latitude) > 90 ||
    !Number.isFinite(center.longitude) ||
    Math.abs(center.longitude) > 180
  ) {
    throw new UserError('Geçerli bir konum ve arama yarıçapı gerekiyor.');
  }
  if (radiusMeters > MAX_SEARCH_RADIUS_M) return [];

  const key = cacheKey(center, radiusMeters);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.stations;
  const pending = inFlight.get(key);
  if (pending) return pending;
  const request = loadStations(center, radiusMeters)
    .then(({ stations, cacheable }) => {
      // TomTom kaynaklı sonuç asla buraya yazılmıyor — bkz. dosya başındaki not.
      if (cacheable) {
        for (const [entryKey, entry] of cache) {
          if (Date.now() - entry.at >= CACHE_TTL_MS) cache.delete(entryKey);
        }
        if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value!);
        cache.set(key, { stations, at: Date.now() });
      }
      return stations;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, request);
  return request;
}

async function loadStations(
  center: Coords,
  radiusMeters: number,
): Promise<{ stations: Station[]; cacheable: boolean }> {
  let stations: Station[] = [];
  // Hatalar saklanıyor: "bölgede istasyon yok" ile "istasyonlara ulaşamadık"
  // aynı şey değil. Faz 10'a kadar ikisi de sessizce boş liste dönüyordu, yani
  // internet yokken kullanıcıya "burada istasyon yok" denmiş oluyordu.
  let tomtomHatasi: unknown = null;
  let ocmHatasi: unknown = null;
  const kotaDoldu = !withinBudget(1);
  // TomTom'a hiç gidilmediyse (kota doldu) ya da TomTom boş dönüp OCM'e
  // düşüldüyse sonuç OCM'e ait sayılır — önbelleklenebilir. TomTom bir şey
  // döndürdüyse (dolu ya da onaylı boş) hiç önbelleklenmez.
  let cacheable = kotaDoldu;

  if (!kotaDoldu) {
    try {
      requestCount += 1;
      stations = await tomtom.searchStations(center, radiusMeters);

      // Tam 100 geldiyse liste kırpılmış demektir; alanı bölüp tekrar soruyoruz.
      if (stations.length >= tomtom.TOMTOM_MAX_RESULTS && withinBudget(4)) {
        stations = dedupe([...stations, ...(await searchQuadrants(center, radiusMeters))]);
      }
    } catch (hata) {
      tomtomHatasi = hata;
      stations = [];
    }
  }

  // TomTom hiçbir şey veremediyse (hata, kota, ya da gerçekten boş bölge)
  // yedeğe düşüyoruz. Kapsaması zayıf ama sınırsız.
  if (stations.length === 0) {
    try {
      stations = await ocm.searchStations(center, radiusMeters);
      cacheable = true;
    } catch (hata) {
      ocmHatasi = hata;
    }
  }

  if (stations.length === 0) {
    // Yedek de yanıt veremediyse elimizde sonuç YOK; boş liste dönüp bunu
    // önbelleğe yazmak iki kat yanlış olurdu: kullanıcı yanlış bilgilenir ve
    // bağlantı geri gelse bile harita önbellek süresi (10 dk) boyunca boş
    // kalırdı. Bu yüzden burada yazmadan fırlatıyoruz.
    if (ocmHatasi ?? tomtomHatasi) throw ocmHatasi ?? tomtomHatasi;
    if (kotaDoldu) {
      throw new UserError(
        'Günlük istasyon sorgu sınırına ulaşıldı. Yarın tekrar denemen gerekiyor.',
      );
    }
  }

  return {
    stations: stations.filter((station) => distanceMeters(center, station.coords) <= radiusMeters),
    cacheable,
  };
}

/**
 * Bir istasyonun canlı doluluğu. Veri 3 dakikada bir tazeleniyor.
 * Sağlayıcı desteklemiyorsa (ör. OCM) `null` döner.
 */
export async function fetchAvailability(
  station: Pick<Station, 'availabilityId'>,
): Promise<StationAvailabilitySummary | null> {
  if (!station.availabilityId) return null;
  if (!withinBudget(1)) return null;
  requestCount += 1;
  return tomtom.fetchAvailability(station.availabilityId).catch(() => null);
}

/** Hata ayıklama ve testler için: bugünkü istek sayısı. */
export function requestsUsedToday(): number {
  return requestCount;
}
