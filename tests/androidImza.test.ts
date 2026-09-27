import { describe, expect, it } from 'vitest';
import withAndroidReleaseSigning from '../plugins/withAndroidReleaseSigning';

const { imzaEkle } = withAndroidReleaseSigning;

/**
 * `expo prebuild`'in ürettiği `android/app/build.gradle`'ın imza bölümü
 * (Expo SDK 57 şablonu, 2026-09-27'de `android-surumu` worktree'sinden alındı).
 */
const SABLON = `    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug
            def enableShrinkResources = findProperty('android.enableShrinkResourcesInReleaseBuilds') ?: 'false'
            shrinkResources enableShrinkResources.toBoolean()
        }
    }
`;

/** `buildTypes { … }` bölümü — `signingConfigs`'teki yeni `release` bloğu karışmasın. */
function buildTypes(gradle: string): string {
  return gradle.slice(gradle.indexOf('buildTypes {'));
}

describe('withAndroidReleaseSigning — build.gradle dönüşümü', () => {
  it('signingConfigs içine upload anahtarını gradle özelliklerinden okuyan release ekler', () => {
    const sonuc = imzaEkle(SABLON);
    const imzalar = sonuc.slice(sonuc.indexOf('signingConfigs {'), sonuc.indexOf('buildTypes {'));
    expect(imzalar).toContain('release {');
    for (const ad of [
      'EROUTE_UPLOAD_STORE_FILE',
      'EROUTE_UPLOAD_STORE_PASSWORD',
      'EROUTE_UPLOAD_KEY_ALIAS',
      'EROUTE_UPLOAD_KEY_PASSWORD',
    ]) {
      expect(imzalar).toContain(`findProperty('${ad}')`);
    }
  });

  it('release derlemesi anahtar tanımlıysa upload, değilse debug imzasını kullanır', () => {
    const release = buildTypes(imzaEkle(SABLON)).split('release {')[1];
    expect(release).toContain(
      "signingConfig findProperty('EROUTE_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );
  });

  it('debug derlemesine dokunmaz', () => {
    const debug = buildTypes(imzaEkle(SABLON)).split('release {')[0];
    expect(debug).toContain('signingConfig signingConfigs.debug');
    expect(debug).not.toContain('EROUTE_UPLOAD');
  });

  // `expo prebuild` `--clean` olmadan mevcut dosyanın üstüne tekrar çalışabiliyor.
  it('ikinci kez uygulanınca dosyayı değiştirmez', () => {
    const bir = imzaEkle(SABLON);
    expect(imzaEkle(bir)).toBe(bir);
  });

  // Şablon değişirse sessizce debug imzalı paket üretmek yerine prebuild dursun:
  // Play debug imzalı .aab'ı reddeder, ama bu ancak yüklemede anlaşılır.
  it('şablon beklenen biçimde değilse hata verir', () => {
    expect(() => imzaEkle('android {\n}\n')).toThrow(/withAndroidReleaseSigning/);
  });
});
