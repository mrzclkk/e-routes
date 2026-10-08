import { describe, expect, it } from 'vitest';
import withAndroidLightTheme from '../plugins/withAndroidLightTheme';

const { acikTemaEkle } = withAndroidLightTheme;

/** `expo prebuild`'in ürettiği `MainApplication.kt`'nin ilgili bölümü (Expo SDK 57 şablonu). */
const SABLON = `package com.eroutes.app

import android.app.Application
import android.content.res.Configuration

import com.facebook.react.PackageList
import com.facebook.react.ReactApplication

import expo.modules.ApplicationLifecycleDispatcher

class MainApplication : Application(), ReactApplication {

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
  }
}
`;

// Sistem koyuyken uygulama açık temada kalmalı: haritanın dışındaki yerel parçalar
// (Alert başlığı dahil) etkinlik teması koyu çözülünce bozuluyordu. Çağrı
// `Application.onCreate`'te, hiçbir etkinlik yaratılmadan önce olmalı.
describe('withAndroidLightTheme — MainApplication.kt dönüşümü', () => {
  it("Application.onCreate'te, super.onCreate'ten sonra MODE_NIGHT_NO ayarlar", () => {
    const k = acikTemaEkle(SABLON);
    expect(k).toContain('AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO)');
    expect(k).toContain('import androidx.appcompat.app.AppCompatDelegate');
    expect(k.indexOf('super.onCreate()')).toBeLessThan(
      k.indexOf('AppCompatDelegate.setDefaultNightMode'),
    );
  });

  it('React Native yüklenmeden ve diğer başlatmalardan önce çalışır', () => {
    const k = acikTemaEkle(SABLON);
    expect(k.indexOf('AppCompatDelegate.setDefaultNightMode')).toBeLessThan(
      k.indexOf('loadReactNative(this)'),
    );
  });

  it("yalnız onCreate'e dokunur, onConfigurationChanged'e değil", () => {
    const k = acikTemaEkle(SABLON);
    expect(k.match(/setDefaultNightMode/g)).toHaveLength(1);
    expect(k.indexOf('setDefaultNightMode')).toBeLessThan(k.indexOf('onConfigurationChanged'));
  });

  it('iki kez uygulanınca değişmez', () => {
    const bir = acikTemaEkle(SABLON);
    expect(acikTemaEkle(bir)).toBe(bir);
  });

  it('beklenen satırlar yoksa sessizce atlamaz, hata verir', () => {
    expect(() => acikTemaEkle('class MainApplication {}')).toThrow(/super\.onCreate/);
    expect(() => acikTemaEkle('  override fun onCreate() {\n    super.onCreate()\n')).toThrow(
      /Configuration/,
    );
  });
});
