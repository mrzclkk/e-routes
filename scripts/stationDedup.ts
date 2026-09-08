/**
 * Yakın-kopya birleştirme — `scanProvinceStations.ts` ve
 * `dedupeProvinceStations.ts` ortak kullanıyor.
 *
 * SORUN: TomTom'un bindiren ızgara hücreleri aynı fiziksel istasyonu farklı
 * `id` ve birkaç metre kaymış koordinatla döndürebiliyor. `id` farklı olduğu
 * için tarama sırasındaki `Map<id, station>` dedup'ı bunları yakalamıyor;
 * haritada çift pin, listede şişik sayı oluyor. EPDK'nın Eylül 2026 halka
 * açık listesiyle karşılaştırınca ~40 ilde DB fazlası çıktı; başlıca sebep bu.
 *
 * KURAL: yalnızca **işletmeci adı (normalize) AYNI** ve mesafe eşiğin altında
 * ise birleştiriyoruz. Farklı işletmeciler aynı sahada olabilir (akaryakıt
 * istasyonu forecourt'unda ZES + Trugo yan yana) — onlara dokunmuyoruz.
 * İşletmecisi bilinmeyen (`operator == null`) kayıtlar da birleştirilmiyor:
 * hangi istasyona ait olduğu belirsizken kaynak sayısını düşürmek riskli.
 *
 * Bu dosya düz TS: Expo/`@/` alias yok, sadece saf fonksiyon — hem script
 * bağlamında (tsx) hem Vitest'te çalışsın.
 */

export interface DedupCoords {
  latitude: number;
  longitude: number;
}

export interface DedupStation {
  id: string;
  name: string;
  operator: string | null;
  coords?: DedupCoords | null;
  connectors?: unknown[];
  connectorCount?: number;
  maxPowerKw?: number | null;
  currentType?: string;
  address?: string | null;
  town?: string | null;
  province?: string | null;
  availabilityId?: string | null;
}

const EARTH_RADIUS_M = 6_371_000;
const rad = (deg: number) => (deg * Math.PI) / 180;

export function haversineMeters(a: DedupCoords, b: DedupCoords): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}

/** İşletmeci/istasyon adı eşleştirme için sadeleştirme: büyük/küçük, boşluk, nokta/çizgi. */
export function normalizeOperator(name: string | null | undefined): string {
  return (name ?? '').toLocaleLowerCase('tr').replace(/[\s.\-_/&]+/g, '');
}

/**
 * Ayırt edici olmayan (jenerik) istasyon adları — bunlar üzerinden eşleştirme
 * yapmıyoruz, yoksa gerçekten farklı iki "Şarj istasyonu" birleşirdi.
 * `toStation` isim yoksa "Şarj istasyonu" yazıyor (scanProvinceStations.ts).
 */
const JENERIK_ADLAR = new Set([
  '',
  normalizeOperator('Şarj istasyonu'),
  normalizeOperator('Şarj noktası'),
  normalizeOperator('EV şarj istasyonu'),
  normalizeOperator('Elektrikli araç şarj istasyonu'),
]);

/** Bir kaydın "zenginliği" — çift bulununca hangi ayrıntıları koruyacağımızı seçer. */
function richness(s: DedupStation): number {
  return (
    (s.connectorCount ?? 0) * 1000 +
    (s.maxPowerKw ?? 0) +
    (s.address ? 5 : 0) +
    (s.town ? 2 : 0) +
    (s.availabilityId ? 1 : 0)
  );
}

/** Zengin kaydın ayrıntılarını, tutulan kayda kopyalar. `id` DEĞİŞMEZ (puanlar ona bağlı). */
function absorbDetails(keep: DedupStation, richer: DedupStation): void {
  if (richness(richer) <= richness(keep)) return;
  if (Array.isArray(richer.connectors)) keep.connectors = richer.connectors;
  if (typeof richer.connectorCount === 'number') keep.connectorCount = richer.connectorCount;
  if (richer.maxPowerKw != null) keep.maxPowerKw = richer.maxPowerKw;
  if (richer.currentType) keep.currentType = richer.currentType;
  if (richer.address) keep.address = richer.address;
  if (richer.town) keep.town = richer.town;
  if (richer.province) keep.province = richer.province;
  if (richer.availabilityId) keep.availabilityId = richer.availabilityId;
}

export interface MergeResult<T> {
  kept: T[];
  removed: number;
}

/**
 * `thresholdMeters` (varsayılan 50 m) içindeki **aynı istasyonun** kopyalarını
 * tek kayda indirir. İki kayıt "aynı" sayılıyorsa:
 *   - normalize işletmeci adları eşit (ikisi de dolu), YA DA
 *   - normalize istasyon adları eşit (jenerik "Şarj istasyonu" hariç).
 *
 * NEDEN İSİM DE: TomTom bindiren dairelerden aynı istasyonu bazen markasız
 * ("Astor Şarj", operator=null) bazen markalı döndürüyor; yalnızca işletmeci
 * eşleşmesi bunları kaçırıyordu (Ankara'da fazla sayının başlıca kaynağı).
 * Ama FARKLI işletmeci + FARKLI ad olan yakın çiftler DOKUNULMUYOR — TR'de
 * akaryakıt forecourt'unda ZES + Trugo yan yana ayrı ayrı kullanılabilen
 * gerçek istasyonlar; onları silmek "istasyon sayısı doğru olsun" hedefini
 * ters yönde bozardı.
 *
 * Girdi dizisini bozmaz; yeni bir dizi döndürür (tutulan kayıtlar aynı nesne
 * referansları — ayrıntı emilirse yerinde güncellenir). Kova (grid bucket)
 * ile O(n) civarı.
 */
export function mergeNearDuplicates<T extends DedupStation>(
  stations: readonly T[],
  thresholdMeters = 50,
): MergeResult<T> {
  // ~55 m'lik kova (0.0005° enlem). Eşik daha büyük verilirse kova da büyüsün.
  const cell = Math.max(0.0005, thresholdMeters / 111_000);
  const buckets = new Map<string, T[]>();
  const kept: T[] = [];
  let removed = 0;

  const bk = (c: DedupCoords, di = 0, dj = 0) =>
    `${Math.round(c.latitude / cell) + di}:${Math.round(c.longitude / cell) + dj}`;

  for (const s of stations) {
    if (!s.coords || typeof s.coords.latitude !== 'number') {
      kept.push(s);
      continue;
    }
    const opKey = normalizeOperator(s.operator);
    const adKey = normalizeOperator(s.name);
    const adEslesebilir = adKey && !JENERIK_ADLAR.has(adKey);
    let dup: T | undefined;

    if (opKey || adEslesebilir) {
      for (let di = -1; di <= 1 && !dup; di += 1) {
        for (let dj = -1; dj <= 1 && !dup; dj += 1) {
          for (const t of buckets.get(bk(s.coords, di, dj)) ?? []) {
            if (!t.coords) continue;
            const opEsit = opKey !== '' && normalizeOperator(t.operator) === opKey;
            const adEsit = adEslesebilir && normalizeOperator(t.name) === adKey;
            if ((opEsit || adEsit) && haversineMeters(s.coords, t.coords) < thresholdMeters) {
              dup = t;
              break;
            }
          }
        }
      }
    }

    if (dup) {
      removed += 1;
      absorbDetails(dup, s);
      continue;
    }

    kept.push(s);
    const key = bk(s.coords);
    const list = buckets.get(key);
    if (list) list.push(s);
    else buckets.set(key, [s]);
  }

  return { kept, removed };
}
