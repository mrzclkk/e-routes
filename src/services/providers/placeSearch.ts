import type { Coords } from '@/types';

/**
 * TomTom Search yanıtının ham sonuçlarını uygulamanın `PlaceResult`'una
 * çeviren SAF katman. Ayrı dosya: `tomtom.ts` `@/config/env` → `react-native`
 * import ediyor ve Vitest bunu çözemiyor; burası saf kalıp test edilebiliyor
 * (`navGuide.ts` deseni).
 */

export type PlaceKind = 'city' | 'district' | 'address' | 'charging' | 'fuel' | 'food' | 'poi';

export interface PlaceResult {
  id: string;
  /** Kısa ad: "Sakarya Üniversitesi", "Samsun" ya da sokak adı. */
  name: string;
  /** Tam adres satırı (ikincil, gri). */
  address: string;
  coords: Coords;
  /**
   * Liste ikonunu ve sıralama bandını belirler. Arama sonuçlarında hep dolu;
   * elle üretilen yerlerde (haritaya uzun basış, "Konumunuz") yok → jenerik pin.
   */
  kind?: PlaceKind;
}

/** TomTom Search API `results[]` öğesinin kullandığımız alanları. */
export interface TomTomHamYer {
  id?: string;
  /** "Geography" | "POI" | "Point Address" | "Street" | "Cross Street" | … */
  type?: string;
  /** Yalnız `type === "Geography"`: "CountrySubdivision" (il) | "Municipality" (ilçe) | … */
  entityType?: string;
  score?: number;
  poi?: { name?: string; classifications?: { code?: string }[] };
  address?: {
    freeformAddress?: string;
    municipality?: string;
    countrySubdivision?: string;
    streetName?: string;
    streetNumber?: string;
  };
  position?: { lat?: number; lon?: number };
}

/** TomTom POI sınıf kodu → kind. Listede yoksa "poi". */
const POI_KIND: Record<string, PlaceKind> = {
  PETROL_STATION: 'fuel',
  ELECTRIC_VEHICLE_STATION: 'charging',
  EV_CHARGING_STATION: 'charging',
  RESTAURANT: 'food',
  CAFE_PUB: 'food',
  FAST_FOOD: 'food',
};

/** Sıralama bandı: coğrafya < şarj/benzin < poi/yemek < adres. */
const BANT: Record<PlaceKind, number> = {
  city: 0,
  district: 0,
  charging: 1,
  fuel: 1,
  poi: 2,
  food: 2,
  address: 3,
};

function kindOf(item: TomTomHamYer): PlaceKind {
  if (item.type === 'Geography') {
    return item.entityType === 'CountrySubdivision' ? 'city' : 'district';
  }
  if (item.type === 'POI') {
    for (const c of item.poi?.classifications ?? []) {
      const k = c.code ? POI_KIND[c.code] : undefined;
      if (k) return k;
    }
    return 'poi';
  }
  if (typeof item.type === 'string' && /address|street/i.test(item.type)) return 'address';
  return 'poi';
}

function adOf(item: TomTomHamYer): string {
  const poiAd = item.poi?.name?.trim();
  if (poiAd) return poiAd;
  const a = item.address ?? {};
  const ilkParca = (a.freeformAddress ?? '').split(',')[0].trim();
  if (item.type === 'Geography')
    return a.municipality || a.countrySubdivision || ilkParca || 'Konum';
  const sokak = [a.streetName, a.streetNumber].filter(Boolean).join(' ').trim();
  return sokak || ilkParca || 'Konum';
}

const tr = (s: string) => s.trim().toLocaleLowerCase('tr');

/** Ad/sorgu kelimelere bölünürken kullanılan ayraçlar (boşluk + tire + eğik + noktalama). */
const AYIRAC = /[\s\-–—/,.()]+/;

/**
 * Marka çakışması temizliği: TomTom fuzzy "samsun" için "Samsung" bayilerini
 * döndürüyor ("samsun" → "samsung" tek harf ikamesi). **Tek kelimelik, ≥4
 * harflik** bir sorguda coğrafya (il/ilçe) DIŞINDAKİ bir sonuç, ancak sorgu
 * adında **tam kelime** olarak geçiyorsa tutulur. Çok kelimeli / kısa
 * sorgularda fuzzy serbest bırakılır (çakışma riski düşük, aşırı süzme pahalı).
 */
function alakali(r: PlaceResult, sorguKelimeleri: string[]): boolean {
  if (r.kind === 'city' || r.kind === 'district') return true;
  if (sorguKelimeleri.length !== 1) return true;
  const q = sorguKelimeleri[0];
  if (q.length < 4) return true;
  return tr(r.name).split(AYIRAC).includes(q);
}

/**
 * Ham TomTom sonuçları → sıralı, yinelemesiz `PlaceResult[]`.
 * - geçersiz (id/konum yok) kayıtlar atılır
 * - aynı ad + ~100 m koordinat yinelemesi tekilleştirilir
 * - band sırası + sorguya tam eşleşen ad öne alınır (TomTom score bandı içinde korunur)
 */
export function islePlaceSonuclari(ham: TomTomHamYer[], sorgu: string): PlaceResult[] {
  const gecerli: PlaceResult[] = [];
  for (const item of ham) {
    const lat = item.position?.lat;
    const lon = item.position?.lon;
    if (!item.id || typeof lat !== 'number' || typeof lon !== 'number') continue;
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    ) {
      continue;
    }
    gecerli.push({
      id: item.id,
      name: adOf(item),
      address: item.address?.freeformAddress ?? '',
      coords: { latitude: lat, longitude: lon },
      kind: kindOf(item),
    });
  }

  const qKelime = tr(sorgu).split(AYIRAC).filter(Boolean);
  const alakalilar = gecerli.filter((r) => alakali(r, qKelime));
  // Hepsi elenirse boş liste göstermektense ham sonuçlara düş.
  const suzulmus = alakalilar.length > 0 ? alakalilar : gecerli;

  const tutulan: PlaceResult[] = [];
  for (const r of suzulmus) {
    const yineleme = tutulan.some(
      (t) =>
        tr(t.name) === tr(r.name) &&
        Math.abs(t.coords.latitude - r.coords.latitude) < 0.001 &&
        Math.abs(t.coords.longitude - r.coords.longitude) < 0.001,
    );
    if (!yineleme) tutulan.push(r);
  }

  const q = tr(sorgu);
  return tutulan
    .map((r, i) => ({ r, i }))
    .sort((a, b) => {
      const bant = BANT[a.r.kind ?? 'poi'] - BANT[b.r.kind ?? 'poi'];
      if (bant !== 0) return bant;
      const aTam = tr(a.r.name) === q ? 0 : 1;
      const bTam = tr(b.r.name) === q ? 0 : 1;
      return aTam - bTam || a.i - b.i;
    })
    .map(({ r }) => r);
}
