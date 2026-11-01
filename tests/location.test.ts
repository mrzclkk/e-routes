import { act } from 'react-test-renderer';
import { beforeEach, expect, test, vi } from 'vitest';
import { deferred, renderHook } from './helpers';
import type { Coords, LocationPermission } from '@/types';
import * as location from '@/services/location';
import { useLocation } from '@/hooks/useLocation';

const appState = vi.hoisted(() => ({
  listener: null as ((state: string) => void) | null,
}));

vi.mock('react-native', () => ({
  AppState: {
    addEventListener: vi.fn((_event: string, listener: (state: string) => void) => {
      appState.listener = listener;
      return { remove: vi.fn() };
    }),
  },
}));
vi.mock('@/services/location', () => ({
  getCurrentCoords: vi.fn(),
  getLastKnownCoords: vi.fn(),
  getPermission: vi.fn(),
  getQuickCoords: vi.fn(),
  requestPermission: vi.fn(),
  servicesEnabled: vi.fn(),
  watchCoords: vi.fn(),
  locationErrorMessage: () => 'Konum alınamadı.',
  servicesOffMessage: () => 'Konum kapalı.',
}));

const granted: LocationPermission = {
  state: 'granted',
  granted: true,
  canAskAgain: true,
  precise: true,
};
/** Android "Tam konumu kullan" / iOS "Tam Konum" kapalı. */
const approximate: LocationPermission = { ...granted, precise: false };
beforeEach(() => {
  vi.resetAllMocks();
  appState.listener = null;
  vi.mocked(location.getPermission).mockResolvedValue(granted);
  vi.mocked(location.servicesEnabled).mockResolvedValue(true);
  vi.mocked(location.getLastKnownCoords).mockResolvedValue(null);
  vi.mocked(location.getQuickCoords).mockRejectedValue(new Error('kaba okuma yok'));
  vi.mocked(location.watchCoords).mockResolvedValue(vi.fn());
});

test('app becoming active during the native prompt does not discard the granted response', async () => {
  const denied: LocationPermission = {
    state: 'undetermined',
    granted: false,
    canAskAgain: true,
    precise: false,
  };
  vi.mocked(location.getPermission).mockResolvedValue(denied);
  const hook = await renderHook(() => useLocation(), undefined);
  const pending = deferred<LocationPermission>();
  vi.mocked(location.requestPermission).mockReturnValue(pending.promise);

  let request!: Promise<void>;
  await act(async () => {
    request = hook.result.request();
    appState.listener?.('active');
  });
  await act(async () => {
    pending.resolve(granted);
    await request;
  });

  expect(location.getPermission).toHaveBeenCalledTimes(1);
  expect(hook.result.status).toBe('granted');
  await hook.unmount();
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
    precise: false,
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
    precise: false,
  });
  await act(async () => {
    await hook.result.request();
    pending.resolve(granted);
  });
  expect(location.watchCoords).not.toHaveBeenCalled();
  expect(hook.result.status).toBe('denied');
  await hook.unmount();
});

test('izin okunurken precise true: yaklaşık konum uyarısı açılışta yanıp sönmez', async () => {
  vi.mocked(location.getPermission).mockReturnValue(deferred<LocationPermission>().promise);
  const hook = await renderHook(() => useLocation(), undefined);
  expect(hook.result.status).toBe('checking');
  expect(hook.result.precise).toBe(true);
  await hook.unmount();
});

test('yaklaşık izin: konum yine akar, precise false', async () => {
  vi.mocked(location.getPermission).mockResolvedValue(approximate);
  const hook = await renderHook(() => useLocation(), undefined);
  expect(hook.result.status).toBe('granted');
  expect(hook.result.precise).toBe(false);
  expect(location.watchCoords).toHaveBeenCalledTimes(1);
  await hook.unmount();
});

test('requestPrecise: kullanıcı hassasa yükseltirse true, precise güncellenir', async () => {
  vi.mocked(location.getPermission).mockResolvedValue(approximate);
  const hook = await renderHook(() => useLocation(), undefined);
  vi.mocked(location.requestPermission).mockResolvedValue(granted);

  let sonuc!: boolean;
  await act(async () => {
    sonuc = await hook.result.requestPrecise();
  });

  expect(sonuc).toBe(true);
  expect(hook.result.precise).toBe(true);
  await hook.unmount();
});

// Android: pencere iki kez reddedilince sistem bir daha açmıyor ve istek
// anında yaklaşık döner; iOS'ta uygulama içinden yükseltme yok. İkisinde de
// çağıran Ayarlar'a yönlendirebilsin diye `false`.
test('requestPrecise: hâlâ yaklaşıksa false', async () => {
  vi.mocked(location.getPermission).mockResolvedValue(approximate);
  const hook = await renderHook(() => useLocation(), undefined);
  vi.mocked(location.requestPermission).mockResolvedValue(approximate);

  let sonuc!: boolean;
  await act(async () => {
    sonuc = await hook.result.requestPrecise();
  });

  expect(sonuc).toBe(false);
  expect(hook.result.status).toBe('granted');
  expect(hook.result.precise).toBe(false);
  await hook.unmount();
});

test('requestPrecise: istek zaten sürerken ikinci çağrı pencere açmaz, false döner', async () => {
  vi.mocked(location.getPermission).mockResolvedValue(approximate);
  const hook = await renderHook(() => useLocation(), undefined);
  const pending = deferred<LocationPermission>();
  vi.mocked(location.requestPermission).mockReturnValue(pending.promise);

  let ilk!: Promise<boolean>;
  let ikinci!: boolean;
  await act(async () => {
    ilk = hook.result.requestPrecise();
    ikinci = await hook.result.requestPrecise();
  });
  await act(async () => {
    pending.resolve(granted);
    await ilk;
  });

  expect(location.requestPermission).toHaveBeenCalledTimes(1);
  expect(ikinci).toBe(false);
  expect(await ilk).toBe(true);
  await hook.unmount();
});

// İlk açılış: cihazın önbelleğinde son bilinen konum yok. GPS'in soğuk sabiti iç mekânda
// dakikalar sürebiliyor; liste o sürece boş kalıyor, kullanıcı uygulamadan çıkıp girince
// (arada bir sabit önbelleğe düşmüş olunca) görünüyordu. Kaba okuma bunu beklemeden doldurur.
test('son bilinen konum yoksa kaba okuma, GPS sabitinden önce coords verir (live false)', async () => {
  const kaba = deferred<{ latitude: number; longitude: number }>();
  vi.mocked(location.getQuickCoords).mockReturnValue(kaba.promise);
  const hook = await renderHook(() => useLocation(), undefined);
  expect(hook.result.status).toBe('granted');
  expect(hook.result.coords).toBeNull();

  await act(async () => {
    kaba.resolve({ latitude: 40.77, longitude: 30.39 });
  });

  expect(hook.result.coords).toEqual({ latitude: 40.77, longitude: 30.39 });
  expect(hook.result.live).toBe(false);
  expect(hook.result.status).toBe('granted');
  await hook.unmount();
});

test('son bilinen konum varsa kaba okuma istenmez', async () => {
  vi.mocked(location.getLastKnownCoords).mockResolvedValue({ latitude: 41, longitude: 29 });
  const hook = await renderHook(() => useLocation(), undefined);

  expect(location.getQuickCoords).not.toHaveBeenCalled();
  expect(hook.result.coords).toEqual({ latitude: 41, longitude: 29 });
  await hook.unmount();
});

test('kaba okuma gerçek GPS sabitinden SONRA gelirse üstüne yazmaz', async () => {
  const kaba = deferred<{ latitude: number; longitude: number }>();
  vi.mocked(location.getQuickCoords).mockReturnValue(kaba.promise);
  let onFix!: (value: Coords) => void;
  vi.mocked(location.watchCoords).mockImplementation((callback) => {
    onFix = callback;
    return Promise.resolve(vi.fn());
  });
  const hook = await renderHook(() => useLocation(), undefined);

  await act(async () => {
    onFix({ latitude: 40.7, longitude: 30.4 });
  });
  await act(async () => {
    kaba.resolve({ latitude: 39, longitude: 32 });
  });

  expect(hook.result.coords).toEqual({ latitude: 40.7, longitude: 30.4 });
  expect(hook.result.live).toBe(true);
  await hook.unmount();
});

test('kaba okuma başarısız olursa sessizce geçilir: hata yok, izleme sürer', async () => {
  vi.mocked(location.getQuickCoords).mockRejectedValue(new Error('ağ konumu kapalı'));
  const hook = await renderHook(() => useLocation(), undefined);

  expect(hook.result.status).toBe('granted');
  expect(hook.result.error).toBeNull();
  expect(hook.result.coords).toBeNull();
  expect(location.watchCoords).toHaveBeenCalledTimes(1);
  await hook.unmount();
});
