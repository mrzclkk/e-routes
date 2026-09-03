import type { Coordinate, Route, RoutePoint } from '../../../../../shared/src/index.ts';
import type { RoutingProvider } from '../RoutingProvider.ts';
import { CORRIDORS, type Corridor } from './corridors.ts';

const SNAP_THRESHOLD_KM = 60;
const AVERAGE_SPEED_KMH = 85;
const INTERPOLATION_STEPS = 12;
const EARTH_RADIUS_KM = 6371;

function haversineKm(a: Coordinate, b: Coordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

function polylineLengthKm(points: Coordinate[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    if (previous === undefined || current === undefined) {
      continue;
    }
    total += haversineKm(previous, current);
  }
  return total;
}

interface Snap {
  index: number;
  distanceKm: number;
}

function nearestVertex(point: Coordinate, waypoints: Coordinate[]): Snap {
  let best: Snap = { index: -1, distanceKm: Infinity };
  waypoints.forEach((waypoint, index) => {
    const distanceKm = haversineKm(point, waypoint);
    if (distanceKm < best.distanceKm) {
      best = { index, distanceKm };
    }
  });
  return best;
}

/** Düz çizgi yerine hafif kavisli interpolasyon — sentetik görünmesin diye. */
function interpolate(from: Coordinate, to: Coordinate): Coordinate[] {
  const points: Coordinate[] = [];
  for (let step = 1; step < INTERPOLATION_STEPS; step += 1) {
    const t = step / INTERPOLATION_STEPS;
    const bow = Math.sin(Math.PI * t) * 0.12;
    points.push({
      lat: from.lat + (to.lat - from.lat) * t + bow,
      lon: from.lon + (to.lon - from.lon) * t,
    });
  }
  return points;
}

function corridorSlice(from: Coordinate, to: Coordinate, corridors: Corridor[]): Coordinate[] {
  for (const corridor of corridors) {
    const start = nearestVertex(from, corridor.waypoints);
    const end = nearestVertex(to, corridor.waypoints);
    const bothSnap =
      start.distanceKm <= SNAP_THRESHOLD_KM &&
      end.distanceKm <= SNAP_THRESHOLD_KM &&
      start.index !== end.index;
    if (!bothSnap) {
      continue;
    }
    const low = Math.min(start.index, end.index);
    const high = Math.max(start.index, end.index);
    const slice = corridor.waypoints.slice(low + 1, high);
    return start.index < end.index ? slice : [...slice].reverse();
  }
  return interpolate(from, to);
}

/**
 * Deterministik, tamamen yerel rota motoru. Eski mobil projeden alınan
 * ispatlanmış desen (bkz. spec §2) — Faz 5'te gerçek bir OSM tabanlı
 * motorla değiştirilecek, testlerde kalıcı kalacak.
 */
export class MockRoutingProvider implements RoutingProvider {
  private readonly corridors: Corridor[];

  constructor(corridors: Corridor[] = CORRIDORS) {
    this.corridors = corridors;
  }

  async buildRoute(origin: RoutePoint, destination: RoutePoint): Promise<Route> {
    const middle = corridorSlice(origin.coordinate, destination.coordinate, this.corridors);
    const polyline: Coordinate[] = [origin.coordinate, ...middle, destination.coordinate];
    const distanceKm = polylineLengthKm(polyline);
    return {
      origin,
      destination,
      polyline,
      distanceKm,
      estimatedDurationMin: Math.round((distanceKm / AVERAGE_SPEED_KMH) * 60),
    };
  }
}
