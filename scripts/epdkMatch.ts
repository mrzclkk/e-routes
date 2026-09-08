/**
 * EPDK kaydı ↔ DB istasyonu eşleştirme — saf fonksiyonlar.
 * `matchEpdk.ts` çalıştırıcısı ve Vitest kullanıyor. I/O yok.
 *
 * AMAÇ: EPDK'nın "Halka Açık / Özel" etiketini istasyonlarımıza taşıyabilmek
 * için, geocode'lanmış her EPDK satırını en yakın DB istasyonuyla eşle.
 * Eşleşme = mesafe (geocode kesinliğine göre değişken yarıçap) + marka + ad
 * benzerliği + güç uyumu. Açgözlü atama: her iki taraf da en fazla bir kez.
 */

export type Hizmet = 'public' | 'restricted';

export interface EpdkRow {
  srjNo: string;
  name: string;
  /** EPDK "Marka" sütunu — kısa marka ("zes", "Trugo"), bizim `operator` ile eşleşen. */
  marka: string;
  hizmet: Hizmet;
  il: string;
  ilce: string;
  socketCount: number;
  maxPowerKw: number;
  lat: number;
  lng: number;
  /** Google Geocoding `location_type` — kesinlik göstergesi. */
  locationType: string;
}

export interface DbStation {
  id: string;
  name: string;
  operator: string | null;
  coords: { latitude: number; longitude: number };
  connectorCount?: number;
  maxPowerKw?: number | null;
}

const EARTH_RADIUS_M = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}

/**
 * Aday eşleşme yarıçapı. Geocode kesinliği + marka eşleşmesine bağlı:
 *
 * Marka AYNIYSA 1200 m — bir operatörün iki ayrı istasyonu 1,2 km içinde
 * pek olmuyor; EPDK geocode'u sokak/mahalle merkezine düşse bile (Ankara'da
 * ölçüldü: DB↔EPDK çiftlerinin %82'si <400 m ama gerçek eşleşmelerin bir
 * kısmı 400-800 m'de, çünkü GEOMETRIC_CENTER/APPROXIMATE) aynı marka + yakın
 * = aynı istasyon.
 *
 * Marka farklıysa/yoksa geocode kesinliğine göre daha dar — yoğun yerde
 * yan yana rakip operatörleri yanlış eşleştirmemek için.
 */
export function candidateRadius(locationType: string, markaMatches: boolean): number {
  if (markaMatches) return 1200;
  switch (locationType) {
    case 'ROOFTOP':
    case 'RANGE_INTERPOLATED':
      return 300;
    case 'GEOMETRIC_CENTER':
      return 600;
    default:
      return 1000;
  }
}

/** İşletmeci/ad eşleştirme için sadeleştirme (stationDedup ile aynı fikir). */
export function norm(s: string | null | undefined): string {
  return (s ?? '').toLocaleLowerCase('tr').replace(/[\s.\-_/&'"]+/g, '');
}

/** Ad token'ları arasında Jaccard benzerliği (0..1). */
export function tokenOverlap(a: string, b: string): number {
  const ta = new Set(
    a
      .toLocaleLowerCase('tr')
      .split(/[\s.\-_/&]+/)
      .filter((t) => t.length >= 3),
  );
  const tb = new Set(
    b
      .toLocaleLowerCase('tr')
      .split(/[\s.\-_/&]+/)
      .filter((t) => t.length >= 3),
  );
  if (ta.size === 0 || tb.size === 0) return 0;
  let kesisim = 0;
  for (const t of ta) if (tb.has(t)) kesisim += 1;
  return kesisim / (ta.size + tb.size - kesisim);
}

/** Marka (kısa ad) eşleşiyor mu — tam ya da biri diğerini içeriyor. */
function markaEslesir(e: EpdkRow, d: DbStation): 'tam' | 'kismi' | 'yok' {
  const em = norm(e.marka);
  const dm = norm(d.operator);
  if (!em || !dm) return 'yok';
  if (em === dm) return 'tam';
  if (em.includes(dm) || dm.includes(em)) return 'kismi';
  return 'yok';
}

/**
 * Bir (EPDK, DB) çiftinin eşleşme skoru. Aday yarıçapı dışındaysa `null`.
 * Yakınlık her zaman 1200 m'ye göre normalize ediliyor ki farklı yarıçaplı
 * çiftler açgözlü atamada karşılaştırılabilsin.
 *
 * Ağırlık: marka (0..0.8) yakınlıktan (0..1) baskın olabiliyor — aynı marka
 * 800 m, farklı marka 30 m'den daha iyi bir eşleşme (30 m'deki forecourt'ta
 * yan yana duran rakip, kendi EPDK kaydıyla eşleşmeli).
 */
export function scorePair(e: EpdkRow, d: DbStation): number | null {
  const marka = markaEslesir(e, d);
  const dist = haversineMeters(
    { lat: e.lat, lng: e.lng },
    { lat: d.coords.latitude, lng: d.coords.longitude },
  );
  if (dist > candidateRadius(e.locationType, marka === 'tam')) return null;

  let score = Math.max(0, 1 - dist / 1200);
  if (marka === 'tam') score += 0.8;
  else if (marka === 'kismi') score += 0.3;

  score += 0.4 * tokenOverlap(e.name, d.name);

  if (e.maxPowerKw > 0 && d.maxPowerKw && d.maxPowerKw > 0) {
    const oran = Math.max(e.maxPowerKw, d.maxPowerKw) / Math.min(e.maxPowerKw, d.maxPowerKw);
    if (oran <= 1.6) score += 0.15;
  }

  return score;
}

export interface Pair {
  e: number;
  d: number;
  score: number;
}

/**
 * Açgözlü atama: skora göre azalan sırada, her EPDK ve her DB indeksi en
 * fazla bir kez. `minScore` altındaki çiftler atanmıyor (eşleşmedi sayılır).
 * Dönüş: Map<epdkIndex, dbIndex>.
 */
export function assign(pairs: readonly Pair[], minScore = 0.15): Map<number, number> {
  const sirali = [...pairs].sort((a, b) => b.score - a.score);
  const eKullanildi = new Set<number>();
  const dKullanildi = new Set<number>();
  const sonuc = new Map<number, number>();
  for (const p of sirali) {
    if (p.score < minScore) break;
    if (eKullanildi.has(p.e) || dKullanildi.has(p.d)) continue;
    sonuc.set(p.e, p.d);
    eKullanildi.add(p.e);
    dKullanildi.add(p.d);
  }
  return sonuc;
}

export interface ProvinceMatch {
  /** DB istasyon id → EPDK hizmet şekli. Eşleşmeyen DB istasyonu haritada yok. */
  dbAccess: Map<string, Hizmet>;
  matchedPublic: number;
  matchedRestricted: number;
  /** EPDK ile eşleşmeyen DB istasyonu sayısı (kapanmış / yurt dışı / geocode kaçırdı). */
  unmatchedDb: number;
  /** DB'de karşılığı bulunamayan EPDK satırı sayısı (kapsama açığı). */
  unmatchedEpdk: number;
  unmatchedEpdkPublic: number;
}

/** Bir ilin tüm EPDK satırları + DB istasyonları → eşleşme özeti. */
export function matchProvince(epdk: readonly EpdkRow[], db: readonly DbStation[]): ProvinceMatch {
  const pairs: Pair[] = [];
  for (let ei = 0; ei < epdk.length; ei += 1) {
    for (let di = 0; di < db.length; di += 1) {
      const s = scorePair(epdk[ei], db[di]);
      if (s !== null) pairs.push({ e: ei, d: di, score: s });
    }
  }
  const atama = assign(pairs);

  const dbAccess = new Map<string, Hizmet>();
  let matchedPublic = 0;
  let matchedRestricted = 0;
  for (const [ei, di] of atama) {
    const h = epdk[ei].hizmet;
    dbAccess.set(db[di].id, h);
    if (h === 'public') matchedPublic += 1;
    else matchedRestricted += 1;
  }

  const eslesenEpdk = new Set(atama.keys());
  let unmatchedEpdk = 0;
  let unmatchedEpdkPublic = 0;
  for (let ei = 0; ei < epdk.length; ei += 1) {
    if (eslesenEpdk.has(ei)) continue;
    unmatchedEpdk += 1;
    if (epdk[ei].hizmet === 'public') unmatchedEpdkPublic += 1;
  }

  return {
    dbAccess,
    matchedPublic,
    matchedRestricted,
    unmatchedDb: db.length - dbAccess.size,
    unmatchedEpdk,
    unmatchedEpdkPublic,
  };
}
