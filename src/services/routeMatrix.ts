import { env } from '@/config/env';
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
  destinations?: { distance: number }[];
}

/** ~1 m çözünürlük — önbellek anahtarı için. */
const roundKey = (c: Coords) => `${c.latitude.toFixed(5)},${c.longitude.toFixed(5)}`;
const pairKey = (from: Coords, to: Coords) => `${roundKey(from)}->${roundKey(to)}`;

/** OSRM `lon,lat` istiyor; bizim `Coords` `{latitude, longitude}`. */
const toLonLat = (c: Coords) => `${c.longitude},${c.latitude}`;

/** Oturum boyunca; aynı rota / alternatif geçişleri yeniden istek atmıyor. */
const cache = new Map<string, MatrixLeg | null>();

async function tableForGroup(from: Coords, tos: Coords[]): Promise<(MatrixLeg | null)[]> {
  const coords = [from, ...tos].map(toLonLat).join(';');
  const url = `${env.osrmUrl}/table/v1/driving/${coords}?sources=0&annotations=duration,distance`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
  const body = (await res.json()) as OsrmTableResponse;
  if (body.code !== 'Ok' || !body.durations || !body.distances) {
    throw new Error(`OSRM code ${body.code}`);
  }

  // sources=0 → tek satır. j=0 kaynağın kendisi; istasyon i → sütun i+1.
  return tos.map((_, i) => {
    const seconds = body.durations?.[0]?.[i + 1] ?? null;
    const meters = body.distances?.[0]?.[i + 1] ?? null;
    if (seconds === null || meters === null) return null;
    const snapMeters = body.destinations?.[i + 1]?.distance ?? 0;
    return { seconds, meters, snapMeters };
  });
}

/**
 * `pairs[i].from` → `pairs[i].to` sürüş bacakları, girdi sırasında.
 *
 * Aynı `from`'lu çiftler tek `/table` çağrısında gruplanır. Önbellekte olan
 * çiftler gruptan düşülür. Bir grubun isteği patlarsa o grubun elemanları
 * `null`; **hepsi** patlarsa fonksiyon fırlatır (çağıran heuristic'e düşer).
 */
export async function routeMatrixLegs(
  pairs: { from: Coords; to: Coords }[],
): Promise<(MatrixLeg | null)[]> {
  const result: (MatrixLeg | null)[] = new Array(pairs.length).fill(null);
  const groups = new Map<string, number[]>();

  pairs.forEach((p, i) => {
    const cached = cache.get(pairKey(p.from, p.to));
    if (cached !== undefined) {
      result[i] = cached;
      return;
    }
    const gk = roundKey(p.from);
    const list = groups.get(gk);
    if (list) list.push(i);
    else groups.set(gk, [i]);
  });

  if (groups.size === 0) return result;

  const settled = await Promise.allSettled(
    [...groups.values()].map(async (idxs) => {
      const from = pairs[idxs[0]].from;
      const legs = await tableForGroup(
        from,
        idxs.map((i) => pairs[i].to),
      );
      idxs.forEach((i, k) => {
        result[i] = legs[k];
        cache.set(pairKey(pairs[i].from, pairs[i].to), legs[k]);
      });
    }),
  );

  if (settled.length > 0 && settled.every((s) => s.status === 'rejected')) {
    throw (settled[0] as PromiseRejectedResult).reason;
  }
  return result;
}

/** Yalnız test. */
export function _clearRouteMatrixCache(): void {
  cache.clear();
}
