import { act } from 'react-test-renderer';
import { afterEach, expect, test, vi } from 'vitest';
import { deferred, renderHook } from './helpers';
import { useNavGuide } from '@/hooks/useNavGuide';
import { useLocation } from '@/hooks/useLocation';
import { findStationsAlongRoute } from '@/services/routeStations';
import type { Route, RouteStation } from '@/types';

vi.mock('@/hooks/useLocation', () => ({ useLocation: vi.fn() }));
vi.mock('@/services/routeStations', () => ({ findStationsAlongRoute: vi.fn() }));

const rota: Route = {
  id: 'r',
  points: [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 31.0 },
  ],
  encodedPolyline: 'x',
  distanceMeters: 85000,
  durationSeconds: 3600,
  steps: [
    {
      maneuver: { type: 'depart', location: { latitude: 40, longitude: 30 } },
      name: 'A',
      distanceMeters: 42000,
      durationSeconds: 1800,
    },
    {
      maneuver: { type: 'turn', modifier: 'right', location: { latitude: 40, longitude: 30.5 } },
      name: 'B',
      distanceMeters: 43000,
      durationSeconds: 1800,
    },
    {
      maneuver: { type: 'arrive', location: { latitude: 40, longitude: 31 } },
      name: '',
      distanceMeters: 0,
      durationSeconds: 0,
    },
  ],
};

const konum = (
  o: Partial<{
    coords: unknown;
    heading: number | null;
    status: 'checking' | 'granted' | 'denied';
  }>,
) => ({
  coords: 'coords' in o ? o.coords : { latitude: 40, longitude: 30.01 },
  heading: o.heading ?? 90,
  speed: null,
  status: o.status ?? 'granted',
  live: true,
  error: null,
  canAskAgain: true,
  request: vi.fn(),
  refresh: vi.fn(),
});

afterEach(() => vi.resetAllMocks());

test('rota başındaki konum → phase guiding, sıradaki manevra B', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('guiding');
  expect(hook.result.nextManeuver?.streetName).toBe('B');
  expect(hook.result.heading).toBe(90);
  await hook.unmount();
});

test('hedefe çok yakın konum → phase arrived, nextManeuver null', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40, longitude: 30.9999 } }) as never,
  );
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('arrived');
  expect(hook.result.nextManeuver).toBeNull();
  await hook.unmount();
});

test('stationsVisible false olsa da istasyonlar bir kez yükleniyor', async () => {
  // Çekmece kapalıyken de haritada pin ve tutamaçta "N istasyon önünde"
  // gösteriliyor; liste görünürlüğü yalnız 30 sn'lik tazelemeyi kapatıyor.
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(findStationsAlongRoute).toHaveBeenCalledTimes(1);
  await hook.unmount();
});

test('çekmece açılıp kapanmak yeni istek atmaz', async () => {
  // `stationsVisible` yalnız 30 sn'lik tazelemeyi açıp kapatıyor; istek
  // effect'inin bağımlılığı DEĞİL. Aksi hâlde her açma/kapama bir OSRM
  // `/table` çağrısı ve tutamaçta "aranıyor…" titremesi olurdu.
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(
    (acik: boolean) => useNavGuide(rota, undefined, acik),
    false as boolean,
  );
  expect(findStationsAlongRoute).toHaveBeenCalledTimes(1);
  await hook.rerender(true);
  await hook.rerender(false);
  expect(findStationsAlongRoute).toHaveBeenCalledTimes(1);
  await hook.unmount();
});

test('tek sapma okuması phase değiştirmez (sönümleme)', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40.01, longitude: 30.5 } }) as never,
  ); // ~1.1 km dik
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  // İlk okumada henüz offRoute değil (sönümleme penceresi dolmadı).
  expect(hook.result.phase).toBe('guiding');
  await hook.unmount();
});

test('hasFix: coords varken true, yokken false', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const varFix = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(varFix.result.hasFix).toBe(true);
  await varFix.unmount();

  vi.mocked(useLocation).mockReturnValue(konum({ coords: null }) as never);
  const yokFix = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(yokFix.result.hasFix).toBe(false);
  await yokFix.unmount();
});

test('locationStatus: useLocation().status ı yansıtır', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({ coords: null, status: 'denied' }) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.locationStatus).toBe('denied');
  await hook.unmount();
});

test('stationsLoading: istek sürerken true, çözülünce false', async () => {
  const bekleyen = deferred<RouteStation[]>();
  vi.mocked(findStationsAlongRoute).mockReturnValue(bekleyen.promise);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, true), undefined);
  expect(hook.result.stationsLoading).toBe(true);
  await act(async () => {
    bekleyen.resolve([]);
    await bekleyen.promise;
  });
  expect(hook.result.stationsLoading).toBe(false);
  await hook.unmount();
});
