import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ExpoConfig } from 'expo/config';
import appConfig from '../app.config';

/**
 * `react-native-maps` config plugin'i Android'de, kendisine
 * `androidGoogleMapsApiKey` verilmezse manifest'teki
 * `com.google.android.geo.API_KEY` girdisini SİLİYOR — Expo'nun
 * `android.config.googleMaps.apiKey` ayarından gelen anahtar dahil. Sonuç:
 * Android'de harita zemini boş (2026-09-24, Android Faz 1'de bulundu).
 */
function haritaEklentisi(): Record<string, unknown> {
  const config = appConfig({
    config: { name: 'E-Route', slug: 'e-route' },
  } as Parameters<typeof appConfig>[0]) as ExpoConfig;
  const girdi = config.plugins?.find(
    (p): p is [string, Record<string, unknown>] => Array.isArray(p) && p[0] === 'react-native-maps',
  );
  if (!girdi) throw new Error("react-native-maps eklentisi app.config.ts'te yok");
  return girdi[1];
}

describe('app.config — react-native-maps anahtarları', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("Android anahtarını react-native-maps eklentisine iletir (yoksa manifest'ten silinir)", () => {
    vi.stubEnv('GOOGLE_MAPS_API_KEY_ANDROID', 'test-android-anahtari');
    expect(haritaEklentisi().androidGoogleMapsApiKey).toBe('test-android-anahtari');
  });

  it('iOS anahtarını iletmeye devam eder', () => {
    vi.stubEnv('GOOGLE_MAPS_API_KEY_IOS', 'test-ios-anahtari');
    expect(haritaEklentisi().iosGoogleMapsApiKey).toBe('test-ios-anahtari');
  });
});
