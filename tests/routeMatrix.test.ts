import { afterEach, expect, test, vi } from 'vitest';
import { routeMatrixLegs, _clearRouteMatrixCache } from '@/services/routeMatrix';

vi.mock('@/config/env', () => ({ env: { osrmUrl: 'https://osrm.test' } }));

afterEach(() => {
  vi.unstubAllGlobals();
  _clearRouteMatrixCache();
});

const okTable = (durs: (number | null)[], dists: (number | null)[], snaps: number[]) => ({
  ok: true,
  json: async () => ({
    code: 'Ok',
    durations: [[0, ...durs]],
    distances: [[0, ...dists]],
    destinations: [{ distance: 0 }, ...snaps.map((d) => ({ distance: d }))],
  }),
});

test('aynı from gruplanır → tek fetch, lon,lat sırası, girdi sırası korunur', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    expect(url).toContain('/table/v1/driving/29,41;29.1,41.05;29.2,41.1');
    expect(url).toContain('sources=0');
    expect(url).toContain('annotations=duration,distance');
    return okTable([120, 300], [1500, 4000], [10, 20]);
  });
  vi.stubGlobal('fetch', fetchMock);

  const legs = await routeMatrixLegs([
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.05, longitude: 29.1 } },
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.1, longitude: 29.2 } },
  ]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(legs).toEqual([
    { seconds: 120, meters: 1500, snapMeters: 10 },
    { seconds: 300, meters: 4000, snapMeters: 20 },
  ]);
});

test('durations hücresi null → o çift null', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => okTable([null], [null], [5])),
  );
  const legs = await routeMatrixLegs([
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 42, longitude: 30 } },
  ]);
  expect(legs[0]).toBeNull();
});

test('ikinci çağrı önbellekten — fetch yok', async () => {
  const fetchMock = vi.fn(async () => okTable([120], [1500], [10]));
  vi.stubGlobal('fetch', fetchMock);
  const pair = { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.05, longitude: 29.1 } };
  await routeMatrixLegs([pair]);
  await routeMatrixLegs([pair]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('tüm gruplar patlarsa fırlatır', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 502, json: async () => ({}) })),
  );
  await expect(
    routeMatrixLegs([
      { from: { latitude: 41, longitude: 29 }, to: { latitude: 42, longitude: 30 } },
    ]),
  ).rejects.toThrow(/OSRM HTTP 502/);
});

test('bir grup patlar, diğeri geçerse → patlayan null, geçen dolu', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url.includes('/driving/29,41;')
        ? okTable([120], [1500], [10])
        : { ok: false, status: 500, json: async () => ({}) },
    ),
  );
  const legs = await routeMatrixLegs([
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.05, longitude: 29.1 } },
    { from: { latitude: 41.5, longitude: 30 }, to: { latitude: 41.6, longitude: 30.1 } },
  ]);
  expect(legs[0]).toEqual({ seconds: 120, meters: 1500, snapMeters: 10 });
  expect(legs[1]).toBeNull();
});
