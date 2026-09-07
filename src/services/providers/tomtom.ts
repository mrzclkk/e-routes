import { env, requireEnv } from '@/config/env';
import { fetchJson } from '@/services/http';
import type {
  ConnectorType,
  Coords,
  CurrentType,
  Station,
  StationAvailabilitySummary,
  StationConnector,
} from '@/types';

/**
 * TomTom Search API — birincil istasyon kaynağı.
 *
 * Neden TomTom, roadmap "Open Charge Map" dediği hâlde: ölçtük. Aynı yarıçapta
 * Sakarya'da OCM 6, TomTom 90 istasyon gösteriyor; İstanbul 3 km'de 7'ye karşı
 * 36. Türkiye kapsaması 5–15 kat daha iyi. Gerekçe ve rakamlar kararlar.md'de.
 */

const BASE = 'https://api.tomtom.com/search/2';

/** TomTom'un "electric vehicle station" POI kategorisi. */
const EV_CATEGORY = 7309;

/**
 * TomTom istek başına en fazla 100 sonuç veriyor ve sayfalama YOK —
 * `ofs=100` boş dönüyor (denendi). Bu yüzden geniş alanlar tek sorguyla
 * çekilemiyor; çağıran taraf alanı hücrelere bölmeli (bkz. chargingStations.ts).
 */
export const TOMTOM_MAX_RESULTS = 100;

/**
 * TomTom soket adları → bizim tiplerimiz.
 *
 * Değerler tahmin değil: beş şehirde 1403 soket kaydı örneklenip sayıldı.
 * Türkiye'de pratikte dört tanesi görülüyor; gerisi eksiksizlik için.
 */
const CONNECTOR_MAP: Record<string, ConnectorType | 'other'> = {
  IEC62196Type2Outlet: 'Type 2',
  IEC62196Type2CableAttached: 'Type 2',
  IEC62196Type2CCS: 'CCS2',
  Chademo: 'CHAdeMO',
  IEC62196Type1: 'Type 1',
  IEC62196Type1CCS: 'other',
  Tesla: 'Tesla',
};

/** DC olduğunu bildiğimiz soketler; gerisi AC sayılıyor. */
const DC_TYPES = new Set<ConnectorType | 'other'>(['CCS2', 'CHAdeMO', 'Tesla']);

interface TomTomConnector {
  connectorType?: string;
  ratedPowerKW?: number;
  currentA?: number;
  currentType?: string;
  voltageV?: number;
}

interface TomTomResult {
  id?: string;
  poi?: { name?: string; brands?: { name?: string }[] };
  address?: {
    municipality?: string;
    localName?: string;
    countrySubdivision?: string;
    freeformAddress?: string;
  };
  position?: { lat?: number; lon?: number };
  chargingPark?: { connectors?: TomTomConnector[] };
  dataSources?: { chargingAvailability?: { id?: string } };
}

function toConnectors(raw: TomTomConnector[]): StationConnector[] {
  // Aynı tip + güç birleşiyor: TomTom her fiziksel soketi ayrı satır olarak
  // veriyor, ekranda "Type 2 22 kW ×3" göstermek istiyoruz.
  const groups = new Map<string, StationConnector>();

  for (const item of raw) {
    const type = CONNECTOR_MAP[item.connectorType ?? ''] ?? 'other';
    const powerKw =
      typeof item.ratedPowerKW === 'number' &&
      Number.isFinite(item.ratedPowerKW) &&
      item.ratedPowerKW > 0
        ? item.ratedPowerKW
        : null;
    const key = `${type}|${powerKw ?? '?'}`;
    const existing = groups.get(key);
    if (existing) existing.count += 1;
    else groups.set(key, { type, powerKw, count: 1 });
  }

  return [...groups.values()].sort((a, b) => (b.powerKw ?? 0) - (a.powerKw ?? 0));
}

function toCurrentType(connectors: StationConnector[]): CurrentType {
  if (connectors.length === 0) return 'unknown';
  if (connectors.some((c) => DC_TYPES.has(c.type))) return 'dc';
  return connectors.some((c) => c.type === 'Type 1' || c.type === 'Type 2') ? 'ac' : 'unknown';
}

function toStation(result: TomTomResult): Station | null {
  const lat = result.position?.lat;
  const lon = result.position?.lon;
  const sourceId = result.id;
  // Konumu olmayan bir istasyon haritada işe yaramaz; sessizce atlıyoruz.
  if (typeof lat !== 'number' || typeof lon !== 'number' || !sourceId) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return null;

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
    // TomTom arama sonucunda fiyat vermiyor.
    price: null,
    // "İstiklal, 347. Sokak, 54050, Serdivan, Sakarya" gibi tam adres.
    address: result.address?.freeformAddress ?? null,
    // TomTom'un Türkiye verisinde alan adları sezgisel DEĞİL; canlı API ile
    // doğrulandı (Bodrum, Çeşme, Gebze örnekleriyle):
    //   municipality       -> İL     ("Istanbul", "Mugla", "Kocaeli")
    //   localName          -> İLÇE   ("Fatih", "Bodrum", "Gebze")
    //   countrySubdivision -> Türkiye'de HER ZAMAN boş
    // Adına bakıp `municipality`yi ilçe sanmak, il/ilçe filtresini çalışmaz
    // hâle getiriyordu: her istasyonun ili boş, ilçesi "Istanbul" oluyordu.
    town: result.address?.localName ?? null,
    province: result.address?.municipality ?? null,
    availability: 'unknown',
    availabilityId: result.dataSources?.chargingAvailability?.id ?? null,
  };
}

/**
 * Bir noktanın çevresindeki istasyonları arar.
 *
 * `radiusMeters` büyüdükçe 100 sonuç sınırına çarpma ihtimali artıyor; çağıran
 * taraf bunu hücrelere bölerek yönetiyor.
 */
export async function searchStations(center: Coords, radiusMeters: number): Promise<Station[]> {
  const key = requireEnv(env.tomtomApiKey, 'EXPO_PUBLIC_TOMTOM_API_KEY');
  const url =
    `${BASE}/nearbySearch/.json?key=${encodeURIComponent(key)}` +
    `&lat=${center.latitude}&lon=${center.longitude}` +
    `&radius=${Math.round(radiusMeters)}` +
    `&categorySet=${EV_CATEGORY}&limit=${TOMTOM_MAX_RESULTS}`;

  const response = await fetchJson<{ results?: TomTomResult[] }>(url);
  if (!response.ok) {
    throw new Error(`TomTom isteği başarısız (HTTP ${response.status})`);
  }

  const body = response.body;
  return (body.results ?? []).map(toStation).filter((s): s is Station => s !== null);
}

/**
 * Canlı müsaitlik. Veri TomTom tarafında 3 dakikada bir tazeleniyor, daha sık
 * sormanın anlamı yok.
 *
 * `availabilityId` arama sonucundaki `dataSources.chargingAvailability.id`;
 * istasyonun kendi kimliği DEĞİL. Her istasyonda bulunmuyor.
 */
export async function fetchAvailability(
  availabilityId: string,
): Promise<StationAvailabilitySummary | null> {
  const key = requireEnv(env.tomtomApiKey, 'EXPO_PUBLIC_TOMTOM_API_KEY');
  const url =
    `${BASE}/chargingAvailability.json?key=${encodeURIComponent(key)}` +
    `&chargingAvailability=${encodeURIComponent(availabilityId)}`;

  const response = await fetchJson<{
    connectors?: { total?: number; availability?: { current?: Record<string, number> } }[];
  }>(url);
  if (!response.ok) return null;

  const body = response.body;

  const summary: StationAvailabilitySummary = {
    available: 0,
    occupied: 0,
    unknown: 0,
    total: 0,
  };
  for (const connector of body.connectors ?? []) {
    const current = connector.availability?.current ?? {};
    summary.available += current.available ?? 0;
    summary.occupied += current.occupied ?? 0;
    summary.unknown += current.unknown ?? 0;
    summary.total += connector.total ?? 0;
  }
  return summary.total > 0 ? summary : null;
}

/**
 * Adres/yer araması — varış noktası seçimi için (Faz 7).
 *
 * Google'ın Geocoding API'si ayrı bir ücretli kalem olurdu; TomTom'un
 * araması elimizdeki ücretsiz kotanın içinde ve Türkiye'de iyi sonuç
 * veriyor. Burada dönen tek şey bir koordinat ve okunabilir bir ad — rota
 * geometrisi yine Google'dan geliyor.
 *
 * `countrySet=TR` ile sonuçlar Türkiye'ye sınırlanıyor: uygulama Türkiye
 * odaklı ve dünya genelinde arama kullanıcıya "Sakarya, Ukrayna" gibi
 * sonuçlar döndürürdü.
 */
export interface PlaceResult {
  id: string;
  /** Kısa ad: "Sakarya Üniversitesi" ya da sokak adı. */
  name: string;
  /** Tam adres satırı. */
  address: string;
  coords: Coords;
}

export async function searchPlaces(query: string, near?: Coords): Promise<PlaceResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const key = requireEnv(env.tomtomApiKey, 'EXPO_PUBLIC_TOMTOM_API_KEY');
  // `near` verilirse sonuçlar kullanıcının çevresine göre sıralanıyor —
  // "Migros" araması İstanbul'daki kullanıcıya İstanbul'dakini önce gösteriyor.
  const yakinlik = near ? `&lat=${near.latitude}&lon=${near.longitude}` : '';
  const url =
    `${BASE}/search/${encodeURIComponent(trimmed)}.json?key=${encodeURIComponent(key)}` +
    `&countrySet=TR&limit=8&typeahead=true${yakinlik}`;

  const response = await fetchJson<{
    results?: {
      id?: string;
      poi?: { name?: string };
      address?: { freeformAddress?: string };
      position?: { lat?: number; lon?: number };
    }[];
  }>(url);
  if (!response.ok) throw new Error(`Arama başarısız (HTTP ${response.status})`);
  const body = response.body;

  return (body.results ?? [])
    .map((item): PlaceResult | null => {
      const lat = item.position?.lat;
      const lon = item.position?.lon;
      if (typeof lat !== 'number' || typeof lon !== 'number' || !item.id) return null;
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        Math.abs(lat) > 90 ||
        Math.abs(lon) > 180
      )
        return null;
      const adres = item.address?.freeformAddress ?? '';
      return {
        id: item.id,
        // POI'nin adı varsa onu, yoksa adresin ilk parçasını başlık yapıyoruz.
        name: item.poi?.name?.trim() || adres.split(',')[0] || 'Konum',
        address: adres,
        coords: { latitude: lat, longitude: lon },
      };
    })
    .filter((r): r is PlaceResult => r !== null);
}
