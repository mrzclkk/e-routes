import { env, requireEnv } from '@/config/env';
import { fetchJson } from '@/services/http';
import type { ConnectorType, Coords, CurrentType, Station, StationConnector } from '@/types';

/**
 * Open Charge Map — yedek istasyon kaynağı.
 *
 * Roadmap'in asıl seçimiydi ama Türkiye kapsaması zayıf çıktı: EPDK Temmuz
 * 2026'da 46.665 soket bildiriyor, OCM'de 3.139 var (~%7). Yine de duruyor,
 * çünkü sınırsız ve TomTom'un günlük kotası dolarsa ya da servis hata verirse
 * elimizde bir şey kalsın. Gerekçe: kararlar.md → "Faz 4 — veri kaynağı".
 */

const BASE = 'https://api.openchargemap.io/v3';

/** OCM botlardan ayırmak için istemci adı istiyor; adil kullanım gereği. */
const CLIENT = 'e-route';

/**
 * OCM soket adları → bizim tiplerimiz.
 *
 * Değerler Türkiye'nin tamamı çekilip sayılarak çıkarıldı (3139 soket):
 * CCS (Type 2) 1598, Type 2 (Socket Only) 1242, Type 2 (Tethered) 156,
 * CHAdeMO 132, Unknown 8, CCS (Type 1) 3.
 */
const CONNECTOR_MAP: Record<string, ConnectorType | 'other'> = {
  'CCS (Type 2)': 'CCS2',
  'Type 2 (Socket Only)': 'Type 2',
  'Type 2 (Tethered Connector)': 'Type 2',
  CHAdeMO: 'CHAdeMO',
  'Type 1 (J1772)': 'Type 1',
  'CCS (Type 1)': 'other',
  'Tesla (Roadster)': 'Tesla',
  'Tesla (Model S/X)': 'Tesla',
};

const DC_TYPES = new Set<ConnectorType | 'other'>(['CCS2', 'CHAdeMO', 'Tesla']);

interface OcmConnection {
  ConnectionType?: { Title?: string };
  PowerKW?: number | null;
  Quantity?: number | null;
  CurrentType?: { Title?: string } | null;
}

interface OcmPoi {
  ID?: number;
  UUID?: string;
  AddressInfo?: {
    Title?: string;
    AddressLine1?: string | null;
    AddressLine2?: string | null;
    Town?: string | null;
    StateOrProvince?: string | null;
    Latitude?: number;
    Longitude?: number;
  };
  OperatorInfo?: { Title?: string } | null;
  DataProvider?: {
    Title?: string;
    WebsiteURL?: string | null;
    License?: string | null;
  } | null;
  UsageCost?: string | null;
  Connections?: OcmConnection[];
}

function toConnectors(raw: OcmConnection[]): StationConnector[] {
  return raw.map((item) => ({
    type: CONNECTOR_MAP[item.ConnectionType?.Title ?? ''] ?? 'other',
    powerKw: typeof item.PowerKW === 'number' && item.PowerKW > 0 ? item.PowerKW : null,
    // OCM aynı tipten kaç adet olduğunu Quantity'de veriyor; yoksa bir tane say.
    count: typeof item.Quantity === 'number' && item.Quantity > 0 ? item.Quantity : 1,
  }));
}

function toCurrentType(connectors: StationConnector[]): CurrentType {
  if (connectors.length === 0) return 'unknown';
  if (connectors.some((c) => DC_TYPES.has(c.type))) return 'dc';
  return connectors.some((c) => c.type === 'Type 1' || c.type === 'Type 2') ? 'ac' : 'unknown';
}

function toStation(poi: OcmPoi): Station | null {
  const lat = poi.AddressInfo?.Latitude;
  const lon = poi.AddressInfo?.Longitude;
  const sourceId = poi.UUID ?? (poi.ID !== undefined ? String(poi.ID) : undefined);
  if (typeof lat !== 'number' || typeof lon !== 'number' || !sourceId) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return null;

  const connectors = toConnectors(poi.Connections ?? []);
  const powers = connectors.map((c) => c.powerKw).filter((p): p is number => p !== null);

  return {
    id: `ocm:${sourceId}`,
    source: 'ocm',
    sourceId,
    attribution: {
      provider: poi.DataProvider?.Title?.trim() || 'Open Charge Map katkıcıları',
      providerUrl: poi.DataProvider?.WebsiteURL?.trim() || 'https://openchargemap.org',
      license: poi.DataProvider?.License?.trim() || 'CC BY 4.0',
    },
    name: poi.AddressInfo?.Title?.trim() || 'Şarj istasyonu',
    coords: { latitude: lat, longitude: lon },
    connectors,
    connectorCount: connectors.reduce((sum, c) => sum + c.count, 0),
    maxPowerKw: powers.length > 0 ? Math.max(...powers) : null,
    currentType: toCurrentType(connectors),
    operator: poi.OperatorInfo?.Title ?? null,
    // OCM'de bazen serbest metin fiyat var ("Ücretsiz", "2.5 TL/kWh" gibi).
    price: poi.UsageCost?.trim() || null,
    // OCM adresi iki satıra bölüyor; ikisi de doluysa birleştiriyoruz.
    address:
      [poi.AddressInfo?.AddressLine1, poi.AddressInfo?.AddressLine2]
        .map((line) => line?.trim())
        .filter(Boolean)
        .join(', ') || null,
    town: poi.AddressInfo?.Town ?? null,
    province: poi.AddressInfo?.StateOrProvince ?? null,
    availability: 'unknown',
    // OCM canlı müsaitlik vermiyor.
    availabilityId: null,
  };
}

export async function searchStations(center: Coords, radiusMeters: number): Promise<Station[]> {
  const key = requireEnv(env.openChargeMapApiKey, 'EXPO_PUBLIC_OPEN_CHARGE_MAP_API_KEY');
  const url =
    `${BASE}/poi/?output=json&client=${CLIENT}` +
    `&latitude=${center.latitude}&longitude=${center.longitude}` +
    `&distance=${(radiusMeters / 1000).toFixed(2)}&distanceunit=km` +
    `&maxresults=500`;

  // Anahtar başlıkta gidiyor, sorgu dizisinde değil: URL'ler günlüklere ve
  // ara belleklere düşüyor, anahtar oralara sızmasın.
  const response = await fetchJson<OcmPoi[]>(url, { headers: { 'X-API-Key': key } });
  if (!response.ok) {
    throw new Error(`Open Charge Map isteği başarısız (HTTP ${response.status})`);
  }

  const body = response.body;
  return body.map(toStation).filter((s): s is Station => s !== null);
}
