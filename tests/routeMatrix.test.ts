import { afterEach, expect, test, vi } from 'vitest';
import { routeMatrixLegs, _clearRouteMatrixCache } from '@/services/routeMatrix';

vi.mock('@/config/env', () => ({ env: { osrmUrl: 'https://osrm.test' } }));

afterEach(() => {
  vi.unstubAllGlobals();
  _clearRouteMatrixCache();
});

/** `sources` × `destinations` matrisi; `snaps` her hedefin yola snap mesafesi. */
const okTable = (durs: (number | null)[][], dists: (number | null)[][], snaps: number[]) => ({
  ok: true,
  status: 200,
  json: async () => ({
    code: 'Ok',
    durations: durs,
    distances: dists,
    destinations: snaps.map((d) => ({ distance: d })),
  }),
});

test('tek kaynak: lon,lat sırası, sources/destinations indeksleri, girdi sırası korunur', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    expect(url).toContain('/table/v1/driving/29,41;29.1,41.05;29.2,41.1');
    expect(url).toContain('sources=0&destinations=1;2');
    expect(url).toContain('annotations=duration,distance');
    return okTable([[120, 300]], [[1500, 4000]], [10, 20]);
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

test('farklı kaynaklı çiftler TEK istekte, her çift kendi hücresini okur', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    // 2 kaynak + 2 hedef.
    expect(url).toContain('sources=0;1&destinations=2;3');
    return okTable(
      [
        [60, 999],
        [888, 90],
      ],
      [
        [700, 9999],
        [8888, 1100],
      ],
      [5, 15],
    );
  });
  vi.stubGlobal('fetch', fetchMock);

  const legs = await routeMatrixLegs([
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.01, longitude: 29.01 } },
    { from: { latitude: 41.5, longitude: 30 }, to: { latitude: 41.51, longitude: 30.01 } },
  ]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(legs).toEqual([
    { seconds: 60, meters: 700, snapMeters: 5 },
    { seconds: 90, meters: 1100, snapMeters: 15 },
  ]);
});

test('durations hücresi null → o çift null', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => okTable([[null]], [[null]], [5])),
  );
  const legs = await routeMatrixLegs([
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 42, longitude: 30 } },
  ]);
  expect(legs[0]).toBeNull();
});

test('ikinci çağrı önbellekten — fetch yok', async () => {
  const fetchMock = vi.fn(async () => okTable([[120]], [[1500]], [10]));
  vi.stubGlobal('fetch', fetchMock);
  const pair = { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.05, longitude: 29.1 } };
  await routeMatrixLegs([pair]);
  await routeMatrixLegs([pair]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('tüm istekler patlarsa fırlatır', async () => {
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

test('çok çift parçalara bölünür (≤100 koordinat); patlayan parçanın çiftleri null', async () => {
  // 60 çift, hepsi farklı kaynak + hedef → 120 koordinat → iki istek.
  const pairs = Array.from({ length: 60 }, (_, i) => ({
    from: { latitude: 40 + i * 0.01, longitude: 30 },
    to: { latitude: 40 + i * 0.01, longitude: 30.01 },
  }));
  let cagri = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      cagri += 1;
      const koordinat = url.split('/driving/')[1].split('?')[0].split(';').length;
      expect(koordinat).toBeLessThanOrEqual(100);
      if (cagri === 1) {
        const n = koordinat / 2;
        const kosegen = (v: number) =>
          Array.from({ length: n }, (_, s) =>
            Array.from({ length: n }, (_, d) => (s === d ? v : 1e6)),
          );
        return okTable(kosegen(30), kosegen(400), Array(n).fill(3));
      }
      return { ok: false, status: 500, json: async () => ({}) };
    }),
  );
  const legs = await routeMatrixLegs(pairs);
  expect(cagri).toBe(2);
  expect(legs[0]).toEqual({ seconds: 30, meters: 400, snapMeters: 3 });
  expect(legs[59]).toBeNull();
});

test('OSRM URL yoksa fırlatır (çağıran heuristic’e düşer)', async () => {
  vi.resetModules();
  vi.doMock('@/config/env', () => ({ env: { osrmUrl: undefined } }));
  const { routeMatrixLegs: bosUrl } = await import('@/services/routeMatrix');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  await expect(
    bosUrl([{ from: { latitude: 41, longitude: 29 }, to: { latitude: 42, longitude: 30 } }]),
  ).rejects.toThrow(/OSRM/);
  expect(fetchMock).not.toHaveBeenCalled();
  vi.doUnmock('@/config/env');
});
