import { afterEach, expect, test, vi } from 'vitest';
import { renderHook } from './helpers';
import { useNavGuide } from '@/hooks/useNavGuide';
import { useLocation } from '@/hooks/useLocation';
import { findStationsAlongRoute } from '@/services/routeStations';
import type { Route } from '@/types';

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

const konum = (o: Partial<{ coords: unknown; heading: number | null }>) => ({
  coords: o.coords ?? { latitude: 40, longitude: 30.01 },
  heading: o.heading ?? 90,
  speed: null,
  status: 'granted',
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

test('stationsActive false → findStationsAlongRoute çağrılmaz', async () => {
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(findStationsAlongRoute).not.toHaveBeenCalled();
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
