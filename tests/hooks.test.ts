import { afterEach, expect, test, vi } from 'vitest';
import { act } from 'react-test-renderer';
import { deferred, renderHook } from './helpers';
import type { Route, Station, StationAvailabilitySummary } from '@/types';
import { computeRoutes } from '@/services/routing';
import { findStationsAlongRoute } from '@/services/routeStations';
import { searchStations, fetchAvailability } from '@/services/chargingStations';
import { loadProvince } from '@/services/stationRepository';
import { useStationStore } from '@/store/stationStore';
import { useRoutes } from '@/hooks/useRoutes';
import { useRouteStations } from '@/hooks/useRouteStations';
import { useStations } from '@/hooks/useStations';
import { useStationAvailability } from '@/hooks/useStationAvailability';
import { useLiveLocation } from '@/hooks/useLiveLocation';
import { useProvinceStations } from '@/hooks/useProvinceStations';

vi.mock('@/services/routing', () => ({ computeRoutes: vi.fn() }));
vi.mock('@/services/routeStations', () => ({
  DEFAULT_CORRIDOR_M: 1000,
  findStationsAlongRoute: vi.fn(),
}));
vi.mock('@/services/chargingStations', () => ({
  MAX_SEARCH_RADIUS_M: 25000,
  searchStations: vi.fn(),
  fetchAvailability: vi.fn(),
}));
// stationStore GERÇEK; yalnızca en alttaki repo çağrısını (Firestore) mock'luyoruz.
vi.mock('@/services/stationRepository', () => ({ loadProvince: vi.fn() }));

const coords = { latitude: 40, longitude: 30 };
const route: Route = {
  id: 'route-0',
  points: [coords],
  encodedPolyline: 'a',
  distanceMeters: 100,
  durationSeconds: 30,
};
const station = { id: 'one', availabilityId: 'live-one', coords } as Station;
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
  useStationStore.setState({ provinces: {} });
});

test('clearing a pending route prevents it from reappearing', async () => {
  const pending = deferred<Route[]>();
  vi.mocked(computeRoutes).mockReturnValue(pending.promise);
  const hook = await renderHook(() => useRoutes(), undefined);
  let search!: Promise<boolean>;
  await act(async () => {
    search = hook.result.search(coords, coords);
  });
  await act(async () => {
    hook.result.clear();
  });
  expect(hook.result.loading).toBe(false);
  await act(async () => {
    pending.resolve([route]);
    await search;
  });
  expect(hook.result.selected).toBeNull();
  expect(await search).toBe(false);
  await hook.unmount();
});

test('a new geometry with the same route id triggers a fresh station search', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  const hook = await renderHook((value: Route | null) => useRouteStations(value), route);
  const pending = deferred<[]>();
  vi.mocked(findStationsAlongRoute).mockReturnValue(pending.promise);
  await hook.rerender({
    ...route,
    encodedPolyline: 'b',
    points: [{ latitude: 41, longitude: 29 }],
  });
  expect(findStationsAlongRoute).toHaveBeenCalledTimes(2);
  expect(hook.result.loading).toBe(true);
  await hook.rerender(null);
  await act(async () => {
    pending.resolve([]);
  });
  expect(hook.result).toEqual({ stations: [], loading: false, error: null });
  await hook.unmount();
});

test('changing the corridor hides the previous result while loading', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  const hook = await renderHook((width: number) => useRouteStations(route, width), 1000);
  vi.mocked(findStationsAlongRoute).mockReturnValue(new Promise(() => {}));
  await hook.rerender(2000);
  expect(hook.result.loading).toBe(true);
  await hook.unmount();
});

test('disabled map search hides old errors, results and pending loading', async () => {
  vi.useFakeTimers();
  const pending = deferred<Station[]>();
  vi.mocked(searchStations).mockReturnValue(pending.promise);
  const hook = await renderHook((radius: number | null) => useStations(coords, radius), 5000);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(600);
  });
  await hook.rerender(30000);
  await act(async () => {
    pending.resolve([station]);
  });
  expect(hook.result).toEqual({ stations: [], loading: false, error: null, tooWide: true });
  await hook.rerender(null);
  expect(hook.result.stations).toEqual([]);
  await hook.unmount();
});

test('a late availability response cannot overwrite another station', async () => {
  const first = deferred<StationAvailabilitySummary | null>();
  const second = deferred<StationAvailabilitySummary | null>();
  vi.mocked(fetchAvailability)
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);
  const hook = await renderHook((s: Station | null) => useStationAvailability(s), station);
  await hook.rerender({ ...station, id: 'two', availabilityId: 'live-two' });
  const summary = { total: 4, available: 2, occupied: 2, unknown: 0 };
  await act(async () => {
    second.resolve(summary);
  });
  await act(async () => {
    first.resolve({ ...summary, available: 4 });
  });
  expect(hook.result.summary).toEqual(summary);
  await hook.rerender(null);
  expect(hook.result.summary).toBeNull();
  await hook.unmount();
});

test('live station search refreshes even when the coordinates stay unchanged', async () => {
  vi.useFakeTimers();
  vi.mocked(searchStations).mockResolvedValue([station]);
  const hook = await renderHook(() => useLiveLocation(coords), undefined);
  expect(searchStations).toHaveBeenCalledTimes(1);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(120000);
  });
  expect(searchStations).toHaveBeenCalledTimes(2);
  await hook.unmount();
});

test('useProvinceStations seçili il için depoyu yükler ve liste verir', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [station], source: 'cache' });
  const hook = await renderHook(
    (sel: { province: string; districts: string[] } | null) => useProvinceStations(sel),
    { province: 'Ankara', districts: [] },
  );
  await act(async () => {
    await Promise.resolve();
  });
  expect(loadProvince).toHaveBeenCalledWith('Ankara');
  expect(hook.result.stations).toEqual([station]);
  await hook.unmount();
});

test('useProvinceStations seçim null ise boş döner, depoyu yüklemez', async () => {
  const hook = await renderHook(
    (sel: { province: string; districts: string[] } | null) => useProvinceStations(sel),
    null,
  );
  expect(hook.result.stations).toEqual([]);
  expect(loadProvince).not.toHaveBeenCalled();
  await hook.unmount();
});
