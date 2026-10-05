import { afterEach, expect, test, vi } from 'vitest';
import { findStationsAlongRoute } from '@/services/routeStations';
import { ensureProvince, getStations } from '@/store/stationStore';
import { routeMatrixLegs } from '@/services/routeMatrix';
import { useStationFilters } from '@/store/stationFilters';
import { distanceMeters, projectOntoPolyline } from '@/utils/geo';
import type { Route, Station } from '@/types';

vi.mock('@/store/stationStore', () => ({ ensureProvince: vi.fn(), getStations: vi.fn() }));
vi.mock('@/services/routeMatrix', () => ({ routeMatrixLegs: vi.fn() }));

// Batıdan doğuya, 40. enlemde düz rota (~42.6 km).
const rota: Route = {
  id: 'r0',
  points: [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.5 },
  ],
  encodedPolyline: 'x',
  distanceMeters: 42600,
  durationSeconds: 1800,
  steps: [],
};

const st = (o: Partial<Station> & { id: string; coords: Station['coords'] }): Station =>
  ({
    source: 'tomtom',
    sourceId: o.id,
    name: o.id,
    connectors: [],
    connectorCount: 0,
    maxPowerKw: null,
    currentType: 'unknown',
    operator: null,
    price: null,
    address: null,
    town: null,
    province: null,
    availability: 'unknown',
    availabilityId: null,
    ...o,
  }) as Station;

afterEach(() => {
  vi.resetAllMocks();
  useStationFilters.setState({ showRestricted: false });
});

test('dik geçit: 600 m üstü aday değil', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'yakin', coords: { latitude: 40.0003, longitude: 30.25 } }), // ~33 m dik
    st({ id: 'uzak', coords: { latitude: 40.01, longitude: 30.25 } }), // ~1,1 km dik
  ]);
  const out = await findStationsAlongRoute(rota);
  expect(out.map((r) => r.station.id)).toEqual(['yakin']);
});

test('<150 m: OSRM çağrılmaz, roadside heuristic (approximate)', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'kenar', coords: { latitude: 40.0009, longitude: 30.25 } }), // ~100 m dik
  ]);
  const out = await findStationsAlongRoute(rota);
  expect(routeMatrixLegs).not.toHaveBeenCalled();
  expect(out[0].detour.approximate).toBe(true);
  expect(out[0].detour.addedSeconds).toBeGreaterThan(0);
});

test('150–600 m: OSRM ile ölçülür, addedSeconds/Meters = 2× leg', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'belirsiz', coords: { latitude: 40.003, longitude: 30.25 } }), // ~333 m dik
  ]);
  vi.mocked(routeMatrixLegs).mockResolvedValue([{ seconds: 90, meters: 1200, snapMeters: 40 }]);
  const out = await findStationsAlongRoute(rota);
  expect(routeMatrixLegs).toHaveBeenCalledTimes(1);
  expect(out[0].detour).toEqual({ addedSeconds: 180, addedMeters: 2400, approximate: false });
});

test('OSRM sapma (2×) 10 dk aşıyorsa listeden düşer', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'cop', coords: { latitude: 40.003, longitude: 30.25 } }),
  ]);
  vi.mocked(routeMatrixLegs).mockResolvedValue([{ seconds: 400, meters: 9000, snapMeters: 30 }]); // 2×400=800 > 600
  const out = await findStationsAlongRoute(rota);
  expect(out).toEqual([]);
});

test('snap mesafesi 500 m üstü → approximate yedek', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'yolsuz', coords: { latitude: 40.003, longitude: 30.25 } }),
  ]);
  vi.mocked(routeMatrixLegs).mockResolvedValue([{ seconds: 90, meters: 1200, snapMeters: 900 }]);
  const out = await findStationsAlongRoute(rota);
  expect(out[0].detour.approximate).toBe(true);
});

test('OSRM tümden patlar → belirsizler approximate, liste yine gelir', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'a', coords: { latitude: 40.003, longitude: 30.25 } }),
  ]);
  vi.mocked(routeMatrixLegs).mockRejectedValue(new Error('OSRM down'));
  const out = await findStationsAlongRoute(rota);
  expect(out).toHaveLength(1);
  expect(out[0].detour.approximate).toBe(true);
});

test('connectorMatch: kesişiyor→match, kesişmiyor→mismatch, soket yok→unknown, araç yok→unknown', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({
      id: 'uygun',
      coords: { latitude: 40.0003, longitude: 30.2 },
      connectors: [{ type: 'CCS2', powerKw: 150, count: 2 }],
    }),
    st({
      id: 'uygunsuz',
      coords: { latitude: 40.0003, longitude: 30.3 },
      connectors: [{ type: 'CHAdeMO', powerKw: 50, count: 1 }],
    }),
    st({ id: 'bilinmez', coords: { latitude: 40.0003, longitude: 30.4 }, connectors: [] }),
  ]);
  const ile = await findStationsAlongRoute(rota, { connectorTypes: ['CCS2', 'Type 2'] });
  expect(Object.fromEntries(ile.map((r) => [r.station.id, r.connectorMatch]))).toEqual({
    uygun: 'match',
    uygunsuz: 'mismatch',
    bilinmez: 'unknown',
  });
  const arasiz = await findStationsAlongRoute(rota);
  expect(arasiz.every((r) => r.connectorMatch === 'unknown')).toBe(true);
});

test('yol boyunca sıralı döner', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'sonda', coords: { latitude: 40.0003, longitude: 30.45 } }),
    st({ id: 'basta', coords: { latitude: 40.0003, longitude: 30.05 } }),
  ]);
  const out = await findStationsAlongRoute(rota);
  expect(out.map((r) => r.station.id)).toEqual(['basta', 'sonda']);
});

test('rotanın illeri HEPSİ error + aday yok → UserError', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('error');
  vi.mocked(getStations).mockReturnValue([]);
  await expect(findStationsAlongRoute(rota)).rejects.toThrow(/alınamadı/);
});

test('yoğun (>400 nokta) rotada uçtaki yakın istasyon hâlâ aday, uzak istasyon hâlâ elenir', async () => {
  // 1000 noktalı düz rota — seyreltme (TARAMA_NOKTA_HEDEFI=400) ve bbox
  // ön-elemesi devreye girsin diye (docs/perf-rota-olusturma-2026-09-09.md).
  const yogunRota: Route = {
    ...rota,
    points: Array.from({ length: 1000 }, (_, i) => ({
      latitude: 40,
      longitude: 30.0 + i * 0.0005, // ~55 m aralıklarla, toplam ~42,6 km
    })),
  };
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'uc-yakin', coords: { latitude: 40.0003, longitude: 30.4995 } }), // rotanın son noktasına ~90 m dik
    st({ id: 'cok-uzak', coords: { latitude: 41, longitude: 30.25 } }), // ~110 km dik
  ]);
  const out = await findStationsAlongRoute(yogunRota);
  expect(out.map((r) => r.station.id)).toEqual(['uc-yakin']);
});

test('showRestricted=false → özel istasyon aday değil', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'acik', coords: { latitude: 40.0003, longitude: 30.2 }, access: 'public' }),
    st({ id: 'ozel', coords: { latitude: 40.0003, longitude: 30.3 }, access: 'restricted' }),
  ]);
  const out = await findStationsAlongRoute(rota);
  expect(out.map((r) => r.station.id)).toEqual(['acik']);
});

test('OSRM kaynağı istasyonun rotadaki kendi izdüşümü — dilim ortası/rota sonu değil', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    // ~4,2 km'de, ~333 m dik (belirsiz bölge). Eski kod 7,5 km'deki dilim
    // ortasından (bu iki köşeli rotada başlangıç köşesinden) ölçüyordu.
    st({ id: 'erken', coords: { latitude: 40.003, longitude: 30.05 } }),
  ]);
  vi.mocked(routeMatrixLegs).mockResolvedValue([{ seconds: 60, meters: 700, snapMeters: 20 }]);
  await findStationsAlongRoute(rota);
  const [[pairs]] = vi.mocked(routeMatrixLegs).mock.calls;
  expect(pairs[0].from.latitude).toBeCloseTo(40, 4);
  expect(pairs[0].from.longitude).toBeCloseTo(30.05, 3);
});

test('seyreltilen virajlı rotada ilerleme TAM rotanın metresiyle ölçülür (OSRM kaynağı istasyonun yanında)', async () => {
  // ~480 km, virajlı (genlik ~250 m, dalga boyu ~3 km), 15.000 nokta: 400
  // noktaya seyreltilince kopyanın kendi uzunluğu ~10 km kısa çıkıyor. Eski
  // kod ilerlemeyi o kısa ölçüyle hesaplayıp tam rotada arıyordu.
  const N = 15000;
  const points = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    return {
      latitude: 40 + 0.00225 * Math.sin(((t * 450) / 3) * 2 * Math.PI),
      longitude: 29 + t * 5.3,
    };
  });
  const virajli: Route = { ...rota, points };
  const yakin = points[Math.round(N * 0.95)];
  // ~330 m dik: belirsiz bölge, OSRM'e gider.
  const istasyon = st({
    id: 'sonda',
    coords: { latitude: yakin.latitude + 0.003, longitude: yakin.longitude },
  });
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([istasyon]);
  vi.mocked(routeMatrixLegs).mockResolvedValue([{ seconds: 60, meters: 700, snapMeters: 20 }]);

  const out = await findStationsAlongRoute(virajli);

  const tam = projectOntoPolyline(istasyon.coords, points);
  expect(Math.abs(out[0].progressMeters - tam.progressMeters)).toBeLessThan(500);
  const [[pairs]] = vi.mocked(routeMatrixLegs).mock.calls;
  expect(distanceMeters(pairs[0].from, istasyon.coords)).toBeLessThan(1000);
});
