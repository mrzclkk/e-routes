import { describe, expect, it } from 'vitest';
import withAndroidTurkishLocale from '../plugins/withAndroidTurkishLocale';

const { dilEkle } = withAndroidTurkishLocale;

/** `expo prebuild`'in ürettiği `MainActivity.kt`'nin ilgili bölümü (Expo SDK 57 şablonu). */
const SABLON = `package com.eroutes.app
import expo.modules.splashscreen.SplashScreenManager

import android.os.Build
import android.os.Bundle

import com.facebook.react.ReactActivity

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    SplashScreenManager.registerOnActivity(this)
    super.onCreate(null)
  }
}
`;

// Cihaz dili Türkçe değilse Android "fi" ligatüründe i'nin noktasını yiyor
// ("Misafır"); uygulama dili Türkçe'ye sabitlenince doğru şekilleniyor.
describe('withAndroidTurkishLocale — MainActivity.kt dönüşümü', () => {
  it("super.onCreate'ten SONRA dili ayarlar ve içe aktarımları ekler", () => {
    const k = dilEkle(SABLON);
    expect(k).toContain('import androidx.appcompat.app.AppCompatDelegate');
    expect(k).toContain('import androidx.core.os.LocaleListCompat');
    expect(k).toContain('LocaleListCompat.forLanguageTags("tr")');
    expect(k.indexOf('super.onCreate(null)')).toBeLessThan(
      k.indexOf('AppCompatDelegate.setApplicationLocales'),
    );
  });

  it('cihaz dili zaten Türkçe ise ya da dil ayarlıysa çalışmaz (koşullu)', () => {
    const k = dilEkle(SABLON);
    expect(k).toContain('getApplicationLocales().isEmpty');
    expect(k).toContain('language != "tr"');
  });

  it('iki kez uygulanınca değişmez', () => {
    const bir = dilEkle(SABLON);
    expect(dilEkle(bir)).toBe(bir);
  });

  it('beklenen satırlar yoksa sessizce atlamaz, hata verir', () => {
    expect(() => dilEkle('class MainActivity {}')).toThrow(/super\.onCreate/);
    expect(() => dilEkle('    super.onCreate(null)\n')).toThrow(/Bundle/);
  });
});
