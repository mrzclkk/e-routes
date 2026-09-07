import { act } from 'react-test-renderer';
import { beforeEach, expect, test, vi } from 'vitest';
import { deferred, renderHook } from './helpers';
import type { Coords, LocationPermission } from '@/types';
import * as location from '@/services/location';
import { useLocation } from '@/hooks/useLocation';

vi.mock('react-native', () => ({
  AppState: { addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
}));
vi.mock('@/services/location', () => ({
  getCurrentCoords: vi.fn(),
  getLastKnownCoords: vi.fn(),
  getPermission: vi.fn(),
  requestPermission: vi.fn(),
  servicesEnabled: vi.fn(),
  watchCoords: vi.fn(),
  locationErrorMessage: () => 'Konum alınamadı.',
}));

const granted: LocationPermission = { state: 'granted', granted: true, canAskAgain: true };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(location.getPermission).mockResolvedValue(granted);
  vi.mocked(location.servicesEnabled).mockResolvedValue(true);
  vi.mocked(location.getLastKnownCoords).mockResolvedValue(null);
  vi.mocked(location.watchCoords).mockResolvedValue(vi.fn());
});

test('permission lookup failure leaves the initial checking state', async () => {
  vi.mocked(location.getPermission).mockRejectedValue(new Error('failed'));
  const hook = await renderHook(() => useLocation(), undefined);
  expect(hook.result.status).toBe('denied');
  expect(hook.result.error).toBeTruthy();
  await hook.unmount();
});

test('permission revoked while a GPS subscription is starting stops the late subscription', async () => {
  const pending = deferred<() => void>();
  let onCoords!: (value: Coords) => void;
  vi.mocked(location.watchCoords).mockImplementation((callback) => {
    onCoords = callback;
    return pending.promise;
  });
  const hook = await renderHook(() => useLocation(), undefined);
  vi.mocked(location.requestPermission).mockResolvedValue({
    state: 'denied',
    granted: false,
    canAskAgain: false,
  });
  await act(async () => {
    await hook.result.request();
  });
  const stop = vi.fn();
  await act(async () => {
    onCoords({ latitude: 40, longitude: 30 });
    pending.resolve(stop);
  });
  expect(stop).toHaveBeenCalledTimes(1);
  expect(hook.result.coords).toBeNull();
  expect(hook.result.status).toBe('denied');
  await hook.unmount();
});

test('a stale permission response cannot undo the newer permission decision', async () => {
  const pending = deferred<LocationPermission>();
  vi.mocked(location.getPermission).mockReturnValue(pending.promise);
  const hook = await renderHook(() => useLocation(), undefined);
  vi.mocked(location.requestPermission).mockResolvedValue({
    state: 'denied',
    granted: false,
    canAskAgain: false,
  });
  await act(async () => {
    await hook.result.request();
    pending.resolve(granted);
  });
  expect(location.watchCoords).not.toHaveBeenCalled();
  expect(hook.result.status).toBe('denied');
  await hook.unmount();
});
