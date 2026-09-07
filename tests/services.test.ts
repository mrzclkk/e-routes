import { afterEach, expect, test, vi } from 'vitest';
import { deferred } from './helpers';
import { decodePolyline } from '@/services/polyline';
import { distanceMeters, distanceToPolylineMeters, progressAlongPolyline } from '@/utils/geo';
import { normalizeSearch } from '@/utils/text';
import { validateVehicle, type Station } from '@/types';
import { fetchJson } from '@/services/http';
import * as tomtom from '@/services/providers/tomtom';
import * as ocm from '@/services/providers/openChargeMap';
import { searchStations } from '@/services/chargingStations';
import { findStationsAlongRoute, sampleAlongRoute } from '@/services/routeStations';
import { ensureProvince, getStations } from '@/store/stationStore';

vi.mock('@/config/env', () => ({ env: {}, requireEnv: () => 'test-key' }));
vi.mock('@/services/providers/tomtom', () => ({
  TOMTOM_MAX_RESULTS: 100,
  searchStations: vi.fn(),
  fetchAvailability: vi.fn(),
}));
vi.mock('@/services/providers/openChargeMap', () => ({ searchStations: vi.fn() }));
vi.mock('@/store/stationStore', () => ({ ensureProvince: vi.fn(), getStations: vi.fn() }));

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

test('samples sparse route segments, includes endpoints and respects the 20-query limit', () => {
  const points = [
    { latitude: 40, longitude: 30 },
    { latitude: 40, longitude: 40 },
  ];
  const samples = sampleAlongRoute(points, [0, distanceMeters(points[0], points[1])]);
  expect(samples).toHaveLength(20);
  expect(samples[0]).toEqual(points[0]);
  expect(samples.at(-1)?.longitude).toBeCloseTo(40);
  expect(samples[10].longitude).toBeGreaterThan(34);
  expect(samples[10].longitude).toBeLessThan(36);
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

const rota = {
  id: 'route-0',
  points: [
    { latitude: 40, longitude: 30 },
    { latitude: 40, longitude: 30.5 },
  ],
  encodedPolyline: 'x',
  distanceMeters: 1000,
  durationSeconds: 60,
};

test('findStationsAlongRoute koridor dışını eler, yol boyunca sıralar', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    { id: 'basta', coords: { latitude: 40.0, longitude: 30.0 } },
    { id: 'sonda', coords: { latitude: 40.0, longitude: 30.5 } },
    { id: 'uzak', coords: { latitude: 40.5, longitude: 30.25 } },
  ] as Station[]);
  const out = await findStationsAlongRoute(rota as never, 1000);
  expect(out.map((r) => r.station.id)).toEqual(['basta', 'sonda']);
});

test('findStationsAlongRoute rotanın illeri HEPSİ patlarsa fırlatır (boş liste değil)', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('error');
  vi.mocked(getStations).mockReturnValue([]);
  await expect(findStationsAlongRoute(rota as never, 1000)).rejects.toThrow(/alınamadı/);
});
