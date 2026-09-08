import { provincesForPolyline } from '@/data/turkeyProvinces';
import { UserError } from '@/services/errors';
import { routeMatrixLegs } from '@/services/routeMatrix';
import { ensureProvince, getStations } from '@/store/stationStore';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import { cumulativeAlong, projectOntoPolyline } from '@/utils/geo';
import type { ConnectorType, Coords, Route, RouteStation, Station } from '@/types';

/**
 * Rotanın koridorundaki şarj istasyonları — akıllı sürüm (Spec 1).
 *
 * AŞAMA 1 (istemci): rotaya dik mesafesi ≤ `corridorMeters` (varsayılan 600 m)
 * olan istasyonlar aday, yol boyunca (`progressMeters`) sıralı.
 * AŞAMA 2: `< CLEAR_ROADSIDE_M` olanlar apaçık yol kenarı → sapma = 2×dik
 * kaba tahmini. `CLEAR_ROADSIDE_M`–`corridorMeters` arası "belirsiz bölge" →
 * OSRM `/table` ile GERÇEK sürüş süresi ölçülür; snap mesafesi çok büyük ya
 * da yol yoksa yine kaba tahmine düşülür. Gidiş-dönüş sapma
 * `> MAX_DETOUR_SECONDS` olan istasyonlar listeden düşer — Google/Apple'ın
 * "uzak istasyonu yakın gösterme" hatasını temizleyen adım budur.
 *
 * OSRM erişilemezse liste yine gelir; sapmalar `approximate: true` işaretli.
 * `docs/superpowers/specs/2026-09-08-akilli-rota-uzeri-istasyon-tasarim.md`.
 */

/** Aşama-1 dik geçidi (`useRouteStations` varsayılanı). */
export const DEFAULT_CORRIDOR_M = 600;
/** Bunun altındaki dik mesafe apaçık yol kenarı — OSRM'e sormuyoruz. */
const CLEAR_ROADSIDE_M = 150;
/** OSRM `/table` için rota bu uzunlukta dilimlere bölünür. */
const SEGMENT_M = 15_000;
/** Yol-kenarı kaba sapma hızı (~29 km/s manevra). */
const MANEUVER_MPS = 8;
/** Gidiş-dönüş sapma bunu aşarsa istasyon listeden düşer. */
const MAX_DETOUR_SECONDS = 600;
/** OSRM istasyona bundan uzak bir yola snap ettiyse ölçüm güvenilmez. */
const OSRM_SNAP_MAX_M = 500;

export interface FindRouteStationsOptions {
  /** Aşama-1 dik geçidi (m). Varsayılan `DEFAULT_CORRIDOR_M`. */
  corridorMeters?: number;
  /** Seçili aracın soket tipleri. Yoksa `connectorMatch` hep `'unknown'`. */
  connectorTypes?: ConnectorType[];
}

function connectorMatchOf(
  station: Station,
  vehicle: ConnectorType[] | undefined,
): RouteStation['connectorMatch'] {
  if (!vehicle || vehicle.length === 0) return 'unknown';
  if (station.connectors.length === 0) return 'unknown';
  const set = new Set<string>(vehicle);
  return station.connectors.some((c) => set.has(c.type)) ? 'match' : 'mismatch';
}

/** Yol kenarı için kaba sapma: 2×dik mesafe, manevra hızına bölünmüş. */
function roadsideDetour(perpMeters: number): RouteStation['detour'] {
  return {
    addedMeters: Math.round(perpMeters * 2),
    addedSeconds: Math.round((perpMeters * 2) / MANEUVER_MPS),
    approximate: true,
  };
}

interface Aday {
  station: Station;
  progressMeters: number;
  perpendicularMeters: number;
}

/** `progressMeters`'e en yakın rota köşesi — OSRM dilim origin'i. */
function nearestVertex(route: Route, cumulative: number[], progress: number): Coords {
  let bestI = 0;
  let bestD = Number.POSITIVE_INFINITY;
  for (let i = 0; i < cumulative.length; i += 1) {
    const d = Math.abs(cumulative[i] - progress);
    if (d < bestD) {
      bestD = d;
      bestI = i;
    }
  }
  return route.points[bestI];
}

export async function findStationsAlongRoute(
  route: Route,
  opts: FindRouteStationsOptions = {},
): Promise<RouteStation[]> {
  if (route.points.length < 2) return [];

  const perpGate = opts.corridorMeters ?? DEFAULT_CORRIDOR_M;
  const cumulative = cumulativeAlong(route.points);
  const showRestricted = useStationFilters.getState().showRestricted;

  // --- Aşama 1: adaylar ---
  const iller = provincesForPolyline(route.points);
  const durumlar = await Promise.all(iller.map((il) => ensureProvince(il)));
  const havuz = getStations(iller).filter((s) => passesAccessFilter(s, showRestricted));

  if (havuz.length === 0 && durumlar.length > 0 && durumlar.every((d) => d === 'error')) {
    throw new UserError('Rota üzerindeki istasyonlar alınamadı. Bağlantını kontrol et.');
  }

  const adaylar: Aday[] = [];
  for (const station of havuz) {
    const { progressMeters, perpendicularMeters } = projectOntoPolyline(
      station.coords,
      route.points,
      cumulative,
    );
    if (perpendicularMeters <= perpGate) {
      adaylar.push({ station, progressMeters, perpendicularMeters });
    }
  }
  adaylar.sort((a, b) => a.progressMeters - b.progressMeters);

  // --- Aşama 2: gerçek sapma (yalnız belirsiz bölge OSRM'e gider) ---
  const belirsiz = adaylar.filter((a) => a.perpendicularMeters >= CLEAR_ROADSIDE_M);
  const legByStation = new Map<string, MatrixLegFor>();

  if (belirsiz.length > 0) {
    const routeLen = cumulative[cumulative.length - 1] ?? 0;
    const pairs = belirsiz.map((a) => {
      const dilim = Math.floor(a.progressMeters / SEGMENT_M);
      const dilimOrta = Math.min((dilim + 0.5) * SEGMENT_M, routeLen);
      return {
        from: nearestVertex(route, cumulative, dilimOrta),
        to: a.station.coords,
        id: a.station.id,
      };
    });
    try {
      const legs = await routeMatrixLegs(pairs.map(({ from, to }) => ({ from, to })));
      pairs.forEach((p, i) => legByStation.set(p.id, legs[i]));
    } catch {
      // OSRM tümden erişilemez → belirsizlerin hepsi aşağıda heuristic'e düşer.
    }
  }

  const vehicle = opts.connectorTypes;
  const sonuc: RouteStation[] = [];
  for (const a of adaylar) {
    let detour: RouteStation['detour'];
    if (a.perpendicularMeters < CLEAR_ROADSIDE_M) {
      detour = roadsideDetour(a.perpendicularMeters);
    } else {
      const leg = legByStation.get(a.station.id) ?? null;
      detour =
        leg && leg.snapMeters <= OSRM_SNAP_MAX_M
          ? {
              addedSeconds: Math.round(2 * leg.seconds),
              addedMeters: Math.round(2 * leg.meters),
              approximate: false,
            }
          : roadsideDetour(a.perpendicularMeters);
    }

    if (detour.addedSeconds > MAX_DETOUR_SECONDS) continue;

    sonuc.push({
      station: a.station,
      progressMeters: Math.round(a.progressMeters),
      perpendicularMeters: Math.round(a.perpendicularMeters),
      detour,
      connectorMatch: connectorMatchOf(a.station, vehicle),
    });
  }
  return sonuc;
}

type MatrixLegFor = Awaited<ReturnType<typeof routeMatrixLegs>>[number];
