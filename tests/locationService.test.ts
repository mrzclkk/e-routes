import { beforeEach, expect, test, vi } from 'vitest';
import * as Location from 'expo-location';
import { getCurrentCoords, watchCoords } from '@/services/location';
import type { LiveFix } from '@/services/location';

vi.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  watchPositionAsync: vi.fn(),
  getCurrentPositionAsync: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(Location.watchPositionAsync).mockReset();
  vi.mocked(Location.getCurrentPositionAsync).mockReset();
});

// Android: `mayShowUserSettingsDialog` varsayılanı `true` — cihazda Google
// "Konum Doğruluğu" kapalıysa HER konum isteği Google'ın ayar penceresini
// açıyor. "No thanks" sonrası uygulama öne dönünce `useLocation` aboneliği
// yeniden kuruyor → pencere yeniden açılıyor → kullanıcı döngüde kalıyor
// (2026-09-25, emülatörde logcat ile doğrulandı).
test('watchCoords: Android Konum Doğruluğu penceresini açtırmaz', async () => {
  vi.mocked(Location.watchPositionAsync).mockResolvedValue({ remove: vi.fn() } as never);

  await watchCoords(() => {});

  expect(vi.mocked(Location.watchPositionAsync).mock.calls[0][0]).toMatchObject({
    mayShowUserSettingsDialog: false,
  });
});

// "Beni bul" kullanıcının kendi dokunuşu: pencereyi açmasına izin veriyoruz ki
// Konum Doğruluğu kapalı cihazda (iç mekânda GPS sabiti gelmeyebilir) kullanıcıya
// açma yolu kalsın. Döngü yapmaz: `AppState` yeniden aboneliği yalnız
// `watchCoords`'u çağırıyor, `getCurrentCoords`'u değil.
test('getCurrentCoords ("beni bul"): Konum Doğruluğu penceresine izin verir', async () => {
  vi.mocked(Location.getCurrentPositionAsync).mockResolvedValue({
    coords: { latitude: 40, longitude: 30, heading: null, speed: null },
  } as never);

  await getCurrentCoords();

  expect(vi.mocked(Location.getCurrentPositionAsync).mock.calls[0][0]).toMatchObject({
    mayShowUserSettingsDialog: true,
  });
});

test('watchCoords: heading/speed geçerliyse taşınır, -1 ise düşer', async () => {
  let onUpdate!: (position: unknown) => void;
  vi.mocked(Location.watchPositionAsync).mockImplementation((_options, callback) => {
    onUpdate = callback as typeof onUpdate;
    return Promise.resolve({ remove: vi.fn() } as never);
  });

  const gelenler: LiveFix[] = [];
  await watchCoords((fix) => gelenler.push(fix));

  onUpdate({ coords: { latitude: 40, longitude: 30, heading: 90, speed: 12 } });
  onUpdate({ coords: { latitude: 40, longitude: 30, heading: -1, speed: -1 } });

  expect(gelenler[0]).toEqual({ latitude: 40, longitude: 30, heading: 90, speed: 12 });
  expect(gelenler[1].heading).toBeUndefined();
  expect(gelenler[1].speed).toBeUndefined();
});
