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
function yapilandirma(): ExpoConfig {
  return appConfig({
    config: { name: 'E-Route', slug: 'e-route' },
  } as Parameters<typeof appConfig>[0]) as ExpoConfig;
}

function haritaEklentisi(): Record<string, unknown> {
  const config = yapilandirma();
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

/**
 * Android manifest'i (fark listesi N11 + "Manifest izinleri", 2026-09-25):
 * Expo şablonu `allowBackup="true"` ve kullanılmayan üç izin getiriyor.
 */
describe('app.config — Android manifest', () => {
  it('uygulama verisini (Firebase oturumu dahil) Google yedeğine vermez', () => {
    expect(yapilandirma().android?.allowBackup).toBe(false);
  });

  it('kullanılmayan hassas izinleri engeller', () => {
    expect(yapilandirma().android?.blockedPermissions).toEqual(
      expect.arrayContaining([
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ]),
    );
  });

  it('konum izinlerini engellemez', () => {
    const engelli = yapilandirma().android?.blockedPermissions ?? [];
    expect(engelli).not.toContain('android.permission.ACCESS_FINE_LOCATION');
    expect(engelli).not.toContain('android.permission.ACCESS_COARSE_LOCATION');
  });
});

/** Android Play yayını (yol haritası Faz 3). */
describe('app.config — Android yayın', () => {
  it('versionCode pozitif bir tam sayı (Play her yüklemede artan değer ister)', () => {
    const kod = yapilandirma().android?.versionCode;
    expect(Number.isInteger(kod)).toBe(true);
    expect(kod).toBeGreaterThan(0);
  });

  it('release imzası eklentisi bağlı (build.gradle dönüşümü)', () => {
    expect(yapilandirma().plugins).toContain('./plugins/withAndroidReleaseSigning');
  });

  it('uyarı düğmelerinin büyük harfe çevrilmesini kapatan eklenti bağlı', () => {
    expect(yapilandirma().plugins).toContain('./plugins/withAndroidAlertDialog');
  });
});

/**
 * React Compiler derlemede AÇIK olmalı (performans, 2026-09-30). SDK 57'de
 * varsayılan kapalı; kod compiler kurallarına göre yazılmış (lint) ama bayrak
 * olmadan hiçbir bileşen otomatik memoize edilmiyordu — telefonda Release
 * derlemesinin kasmasının nedenlerinden biri.
 */
describe('app.json — React Compiler', () => {
  it('experiments.reactCompiler açık', async () => {
    const { default: appJson } = await import('../app.json');
    expect(appJson.expo.experiments?.reactCompiler).toBe(true);
  });
});
