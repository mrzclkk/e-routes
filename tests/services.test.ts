import { afterEach, expect, test, vi } from 'vitest';
import { deferred } from './helpers';
import { decodePolyline } from '@/services/polyline';
import {
  boundingBox,
  cumulativeAlong,
  decimatePolyline,
  distanceMeters,
  distanceToPolylineMeters,
  progressAlongPolyline,
  projectOntoPolyline,
  withinBoundingBox,
} from '@/utils/geo';
import { normalizeSearch } from '@/utils/text';
import { validateVehicle, type Station } from '@/types';
import { fetchJson } from '@/services/http';
import * as tomtom from '@/services/providers/tomtom';
import * as ocm from '@/services/providers/openChargeMap';
import { searchStations } from '@/services/chargingStations';

vi.mock('@/config/env', () => ({ env: {}, requireEnv: () => 'test-key' }));
vi.mock('@/services/providers/tomtom', () => ({
  TOMTOM_MAX_RESULTS: 100,
  searchStations: vi.fn(),
  fetchAvailability: vi.fn(),
}));
vi.mock('@/services/providers/openChargeMap', () => ({ searchStations: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test('decodes the published Google polyline example', () => {
  expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
    { latitude: 38.5, longitude: -120.2 },
    { latitude: 40.7, longitude: -120.95 },
    { latitude: 43.252, longitude: -126.453 },
  ]);
});

test.each(['_', '?', '~~~~~~~?', '!?', '????????_'])('rejects malformed geometry %s', (value) => {
  expect(() => decodePolyline(value)).toThrow();
});

test('matches Turkish and ASCII provider province names', () => {
  for (const [a, b] of [
    ['İstanbul', 'Istanbul'],
    ['Iğdır', 'Igdir'],
    ['Şanlıurfa', 'Sanliurfa'],
  ]) {
    expect(normalizeSearch(a)).toBe(normalizeSearch(b));
  }
});

test('uses segment distance, not distance to the nearest endpoint', () => {
  expect(
    distanceToPolylineMeters({ latitude: 40, longitude: 30.5 }, [
      { latitude: 40, longitude: 30 },
      { latitude: 40, longitude: 31 },
    ]),
  ).toBeLessThan(1);
  expect(
    Number.isFinite(
      distanceMeters({ latitude: 90, longitude: 0 }, { latitude: -90, longitude: 180 }),
    ),
  ).toBe(true);
});

test('vehicle validation enforces the database limits before writing', () => {
  const errors = validateVehicle({
    make: 'x'.repeat(61),
    model: '',
    batteryCapacityKwh: 4,
    maxChargePowerKw: Infinity,
    connectorTypes: [],
  });
  expect(Object.keys(errors)).toHaveLength(5);
});

test('stations within one sparse segment have distinct route progress', () => {
  const points = [
    { latitude: 40, longitude: 30 },
    { latitude: 40, longitude: 31 },
  ];
  const length = distanceMeters(points[0], points[1]);
  const first = progressAlongPolyline({ latitude: 40, longitude: 30.1 }, points, [0, length]);
  const second = progressAlongPolyline({ latitude: 40, longitude: 30.2 }, points, [0, length]);
  expect(first).toBeCloseTo(length * 0.1);
  expect(second).toBeCloseTo(length * 0.2);
});

test('cumulativeAlong: ilk eleman 0, artan', () => {
  const c = cumulativeAlong([
    { latitude: 40, longitude: 30 },
    { latitude: 40, longitude: 30.01 },
    { latitude: 40, longitude: 30.03 },
  ]);
  expect(c[0]).toBe(0);
  expect(c[1]).toBeGreaterThan(500);
  expect(c[2]).toBeGreaterThan(c[1]);
});

test('projectOntoPolyline: dik mesafe + ilerleme + snap tek geçişte', () => {
  const rota = [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.1 },
  ];
  const r = projectOntoPolyline({ latitude: 40.001, longitude: 30.05 }, rota);
  expect(r.perpendicularMeters).toBeGreaterThan(100);
  expect(r.perpendicularMeters).toBeLessThan(120);
  expect(r.snapped.longitude).toBeCloseTo(30.05, 3);
  expect(r.snapped.latitude).toBeCloseTo(40, 4);
  const toplam = cumulativeAlong(rota)[1];
  expect(r.progressMeters).toBeGreaterThan(toplam * 0.4);
  expect(r.progressMeters).toBeLessThan(toplam * 0.6);
});

test('projectOntoPolyline: polyline ötesindeki nokta son köşeye snap', () => {
  const rota = [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.1 },
  ];
  const r = projectOntoPolyline({ latitude: 40, longitude: 30.5 }, rota);
  expect(r.snapped.longitude).toBeCloseTo(30.1, 4);
});

test('decimatePolyline: hedeften kısaysa değişmeden döner', () => {
  const rota = [
    { latitude: 40, longitude: 30 },
    { latitude: 40, longitude: 31 },
  ];
  expect(decimatePolyline(rota, 400)).toBe(rota);
});

test('decimatePolyline: ilk/son köşe her zaman kalır, uzunluk hedefe iner', () => {
  const rota = Array.from({ length: 1000 }, (_, i) => ({
    latitude: 40,
    longitude: 30 + i * 0.001,
  }));
  const seyrek = decimatePolyline(rota, 100);
  expect(seyrek).toHaveLength(100);
  expect(seyrek[0]).toEqual(rota[0]);
  expect(seyrek[seyrek.length - 1]).toEqual(rota[rota.length - 1]);
});

test('boundingBox + withinBoundingBox: pay içindeki nokta true, dışındaki false', () => {
  const rota = [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.5 },
  ];
  const kutu = boundingBox(rota, 1000);
  // ~500 m dik: kutu 1000 m pay verdiği için içeride kalmalı.
  expect(withinBoundingBox({ latitude: 40.0045, longitude: 30.25 }, kutu)).toBe(true);
  // ~50 km uzak: hiçbir makul payla içeride olamaz.
  expect(withinBoundingBox({ latitude: 40.45, longitude: 30.25 }, kutu)).toBe(false);
});

test('boundingBox: pay 0 iken kutu tam köşelerden geçer', () => {
  const rota = [
    { latitude: 40, longitude: 30 },
    { latitude: 41, longitude: 31 },
  ];
  const kutu = boundingBox(rota, 0);
  expect(kutu.minLat).toBeCloseTo(40, 6);
  expect(kutu.maxLat).toBeCloseTo(41, 6);
  expect(kutu.minLon).toBeCloseTo(30, 6);
  expect(kutu.maxLon).toBeCloseTo(31, 6);
});

test('concurrent identical station searches share one provider request', async () => {
  const pending = deferred<Station[]>();
  vi.mocked(tomtom.searchStations).mockReturnValue(pending.promise);
  const center = { latitude: 40.123, longitude: 30.456 };
  const station = { id: 'same', coords: center } as Station;
  const first = searchStations(center, 5000);
  const second = searchStations(center, 5000);
  pending.resolve([station]);
  expect(await first).toEqual([station]);
  expect(await second).toEqual([station]);
  expect(tomtom.searchStations).toHaveBeenCalledTimes(1);
});

test('nearby but different search circles do not share incomplete cached results', async () => {
  vi.mocked(tomtom.searchStations).mockImplementation(async (coords) => [
    { id: String(coords.latitude), coords } as Station,
  ]);
  await searchStations({ latitude: 40.111, longitude: 30 }, 500);
  await searchStations({ latitude: 40.112, longitude: 30 }, 500);
  expect(tomtom.searchStations).toHaveBeenCalledTimes(2);
});

test('provider failures are not cached as an empty region', async () => {
  vi.mocked(tomtom.searchStations).mockRejectedValue(new Error('offline'));
  vi.mocked(ocm.searchStations).mockRejectedValue(new Error('offline'));
  const center = { latitude: 39, longitude: 31 };
  await expect(searchStations(center, 5000)).rejects.toThrow('offline');
  vi.mocked(tomtom.searchStations).mockResolvedValue([
    { id: 'restored', coords: center } as Station,
  ]);
  expect(await searchStations(center, 5000)).toHaveLength(1);
});

test('TomTom-sourced results are never cached (kararlar.md S7, Clause 11.4)', async () => {
  const center = { latitude: 41.5, longitude: 33.5 };
  vi.mocked(tomtom.searchStations).mockResolvedValue([{ id: 'a', coords: center } as Station]);
  await searchStations(center, 4000);
  await searchStations(center, 4000);
  expect(tomtom.searchStations).toHaveBeenCalledTimes(2);
});

test('OCM fallback results are cached across repeat calls', async () => {
  const center = { latitude: 41.6, longitude: 33.6 };
  vi.mocked(tomtom.searchStations).mockResolvedValue([]);
  vi.mocked(ocm.searchStations).mockResolvedValue([{ id: 'b', coords: center } as Station]);
  await searchStations(center, 4000);
  await searchStations(center, 4000);
  expect(ocm.searchStations).toHaveBeenCalledTimes(1);
});

test('timeout also aborts a stalled response body', async () => {
  vi.useFakeTimers();
  let signal!: AbortSignal;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit) => {
      signal = init.signal!;
      return {
        ok: true,
        status: 200,
        json: () =>
          new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            );
          }),
      };
    }),
  );
  const request = fetchJson('https://example.test');
  const rejection = expect(request).rejects.toMatchObject({ name: 'AbortError' });
  await vi.advanceTimersByTimeAsync(15000);
  await rejection;
  expect(signal.aborted).toBe(true);
});
