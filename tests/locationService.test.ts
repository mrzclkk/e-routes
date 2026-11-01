import { beforeEach, expect, test, vi } from 'vitest';
import * as Location from 'expo-location';
import {
  getCurrentCoords,
  getPermission,
  getQuickCoords,
  locationErrorMessage,
  requestPermission,
  servicesOffMessage,
  watchCoords,
} from '@/services/location';
import type { LiveFix } from '@/services/location';

const platform = vi.hoisted(() => ({ OS: 'ios' as 'ios' | 'android' }));
vi.mock('react-native', () => ({ Platform: platform }));

vi.mock('expo-location', () => ({
  Accuracy: { High: 4, Balanced: 3 },
  watchPositionAsync: vi.fn(),
  getCurrentPositionAsync: vi.fn(),
  getForegroundPermissionsAsync: vi.fn(),
  requestForegroundPermissionsAsync: vi.fn(),
}));

beforeEach(() => {
  platform.OS = 'ios';
  vi.mocked(Location.watchPositionAsync).mockReset();
  vi.mocked(Location.getCurrentPositionAsync).mockReset();
  vi.mocked(Location.getForegroundPermissionsAsync).mockReset();
  vi.mocked(Location.requestForegroundPermissionsAsync).mockReset();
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

/** `expo-location` izin cevabı; platform ayrıntısı verilen alanlarla. */
function izinCevabi(ayrinti: Record<string, unknown> = {}) {
  return {
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
    ...ayrinti,
  } as never;
}

// Yaklaşık konum (Android fark listesi S6): mavi nokta ~1 km kayıyor,
// "Yakındaki İstasyonlar" yanlış mesafe gösteriyor, sürüşte "rotadan çıktın"
// sürekli tetikleniyor. Ekranın bunu bilmesi için izinde `precise` taşınıyor.
test('izin: Android hassas konum (fine) → precise', async () => {
  vi.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(
    izinCevabi({ android: { accuracy: 'fine' } }),
  );
  expect((await getPermission()).precise).toBe(true);
});

test('izin: Android yaklaşık konum (coarse) → precise değil', async () => {
  vi.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(
    izinCevabi({ android: { accuracy: 'coarse' } }),
  );
  expect((await getPermission()).precise).toBe(false);
});

test('izin: iOS "Tam Konum" kapalı (reduced) → precise değil', async () => {
  vi.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue(
    izinCevabi({ ios: { scope: 'whenInUse', accuracy: 'reduced' } }),
  );
  expect((await requestPermission()).precise).toBe(false);
});

test('izin: iOS tam doğruluk (full) → precise', async () => {
  vi.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(
    izinCevabi({ ios: { scope: 'whenInUse', accuracy: 'full' } }),
  );
  expect((await getPermission()).precise).toBe(true);
});

// Platform ayrıntısı gelmezse (iOS 14 öncesi hep tam doğruluk) uyarı çıkarmıyoruz.
test('izin: platform ayrıntısı yoksa precise kabul edilir', async () => {
  vi.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(izinCevabi());
  expect((await getPermission()).precise).toBe(true);
});

// "Konum kapalı" mesajı iOS'un Ayarlar yolunu tarif ediyordu; Android'de o yol yok.
test('konum servisi kapalı: Android mesajı iOS yolunu anlatmaz', () => {
  platform.OS = 'android';
  const mesaj = locationErrorMessage({ code: 'E_LOCATION_SERVICES_DISABLED' });
  expect(mesaj).toBe(servicesOffMessage());
  expect(mesaj).not.toContain('Gizlilik');
  expect(mesaj).toContain('Konum');
});

test('konum servisi kapalı: iOS mesajı Konum Servisleri yolunu anlatır', () => {
  platform.OS = 'ios';
  expect(locationErrorMessage(new Error('E_LOCATION_SERVICES_DISABLED'))).toContain(
    'Konum Servisleri',
  );
});

// İlk açılışta son bilinen konum yoksa GPS'in soğuk sabiti iç mekânda dakikalar sürüyor;
// "Yakındaki İstasyonlar" o sürece boş kalıyordu. Kaba okuma Wi-Fi/baz ağından (Balanced)
// beslenir ve — izleme gibi — kullanıcıya Konum Doğruluğu penceresi açtırmaz.
test('getQuickCoords: Balanced doğrulukla ister ve Konum Doğruluğu penceresini açtırmaz', async () => {
  vi.mocked(Location.getCurrentPositionAsync).mockResolvedValue({
    coords: { latitude: 40.7, longitude: 30.4, heading: -1, speed: -1 },
  } as never);

  const fix = await getQuickCoords();

  expect(vi.mocked(Location.getCurrentPositionAsync).mock.calls[0][0]).toMatchObject({
    accuracy: 3,
    mayShowUserSettingsDialog: false,
  });
  expect(fix).toMatchObject({ latitude: 40.7, longitude: 30.4 });
});
