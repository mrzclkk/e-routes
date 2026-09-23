import { env } from '@/config/env';
import { fetchJson } from '@/services/http';
import type { Coords } from '@/types';

/**
 * OSRM `/table` sarmalayıcı — rota noktasından istasyona sürüş süresi/mesafesi
 * (Spec 1, sapma hesabı aşama 2). Self-host OSRM (`env.osrmUrl`), OpenStreetMap
 * yol verisi, istek başına ücretsiz. Sağlayıcı bu dosyada izole: başka bir
 * routing motoruna geçiş tek dosya.
 */

export interface MatrixLeg {
  seconds: number;
  meters: number;
  /** `to` koordinatının OSRM'nin bulduğu en yakın yola snap mesafesi (m). */
  snapMeters: number;
}

interface OsrmTableResponse {
  code: string;
  durations?: (number | null)[][];
  distances?: (number | null)[][];
  /** Yalnız `destinations` parametresindeki noktalar, o sırayla. */
  destinations?: { distance: number }[];
}

/**
 * Bir istekteki çift sayısı. OSRM'in `--max-table-size` varsayılanı 100
 * koordinat; her çift en kötü iki koordinat (farklı kaynak + hedef) getirir.
 */
const PARCA_CIFT = 50;

/** ~1 m çözünürlük — önbellek anahtarı için. */
const roundKey = (c: Coords) => `${c.latitude.toFixed(5)},${c.longitude.toFixed(5)}`;
const pairKey = (from: Coords, to: Coords) => `${roundKey(from)}->${roundKey(to)}`;

/** OSRM `lon,lat` istiyor; bizim `Coords` `{latitude, longitude}`. */
const toLonLat = (c: Coords) => `${c.longitude},${c.latitude}`;

/** Oturum boyunca; aynı rota / alternatif geçişleri yeniden istek atmıyor. */
const cache = new Map<string, MatrixLeg | null>();

/**
 * Tek `/table` isteği: benzersiz kaynaklar × benzersiz hedefler matrisi, her
 * çift kendi hücresini okur. Her istasyonun kaynağı rotadaki KENDİ izdüşümü
 * olduğu için kaynaklar genelde farklı — onları ayrı isteklere bölmek yerine
 * matrisin fazladan hücreleri göze alınıyor (≤ 50×50).
 */
async function tableForPairs(
  osrmUrl: string,
  pairs: { from: Coords; to: Coords }[],
): Promise<(MatrixLeg | null)[]> {
  const kaynakSira = new Map<string, number>();
  const hedefSira = new Map<string, number>();
  const kaynaklar: Coords[] = [];
  const hedefler: Coords[] = [];
  for (const p of pairs) {
    if (!kaynakSira.has(roundKey(p.from))) {
      kaynakSira.set(roundKey(p.from), kaynaklar.length);
      kaynaklar.push(p.from);
    }
    if (!hedefSira.has(roundKey(p.to))) {
      hedefSira.set(roundKey(p.to), hedefler.length);
      hedefler.push(p.to);
    }
  }

  const coords = [...kaynaklar, ...hedefler].map(toLonLat).join(';');
  const sources = kaynaklar.map((_, i) => i).join(';');
  const destinations = hedefler.map((_, j) => kaynaklar.length + j).join(';');
  const url =
    `${osrmUrl}/table/v1/driving/${coords}` +
    `?sources=${sources}&destinations=${destinations}&annotations=duration,distance`;

  // `fetchJson` 15 sn'de keser: OSRM takılırsa rota üstü liste sonsuza kadar
  // "aranıyor"da kalmasın, heuristic'e düşülsün.
  const { ok, status, body } = await fetchJson<OsrmTableResponse>(url);
  if (!ok) throw new Error(`OSRM HTTP ${status}`);
  if (body.code !== 'Ok' || !body.durations || !body.distances) {
    throw new Error(`OSRM code ${body.code}`);
  }

  return pairs.map((p) => {
    const s = kaynakSira.get(roundKey(p.from)) ?? 0;
    const d = hedefSira.get(roundKey(p.to)) ?? 0;
    const seconds = body.durations?.[s]?.[d] ?? null;
    const meters = body.distances?.[s]?.[d] ?? null;
    if (seconds === null || meters === null) return null;
    const snapMeters = body.destinations?.[d]?.distance ?? 0;
    return { seconds, meters, snapMeters };
  });
}

/**
 * `pairs[i].from` → `pairs[i].to` sürüş bacakları, girdi sırasında.
 *
 * Önbellekte olanlar düşülür, kalanlar `PARCA_CIFT`'lik parçalar halinde
 * `/table`'a gider. Bir parçanın isteği patlarsa o parçanın elemanları
 * `null`; **hepsi** patlarsa (ya da OSRM URL'si yoksa) fonksiyon fırlatır —
 * çağıran heuristic'e düşer.
 */
export async function routeMatrixLegs(
  pairs: { from: Coords; to: Coords }[],
): Promise<(MatrixLeg | null)[]> {
  const result: (MatrixLeg | null)[] = new Array(pairs.length).fill(null);
  const bekleyen: number[] = [];

  pairs.forEach((p, i) => {
    const cached = cache.get(pairKey(p.from, p.to));
    if (cached !== undefined) result[i] = cached;
    else bekleyen.push(i);
  });

  if (bekleyen.length === 0) return result;
  const osrmUrl = env.osrmUrl;
  if (!osrmUrl) throw new Error('OSRM adresi tanımlı değil (EXPO_PUBLIC_OSRM_URL).');

  const parcalar: number[][] = [];
  for (let i = 0; i < bekleyen.length; i += PARCA_CIFT) {
    parcalar.push(bekleyen.slice(i, i + PARCA_CIFT));
  }

  const settled = await Promise.allSettled(
    parcalar.map(async (idxs) => {
      const legs = await tableForPairs(
        osrmUrl,
        idxs.map((i) => pairs[i]),
      );
      idxs.forEach((i, k) => {
        result[i] = legs[k];
        cache.set(pairKey(pairs[i].from, pairs[i].to), legs[k]);
      });
    }),
  );

  if (settled.every((s) => s.status === 'rejected')) {
    throw (settled[0] as PromiseRejectedResult).reason;
  }
  return result;
}

/** Yalnız test. */
export function _clearRouteMatrixCache(): void {
  cache.clear();
}
