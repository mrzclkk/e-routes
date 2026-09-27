const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Play'e yüklenecek release derlemesini UPLOAD anahtarıyla imzalar (Android
 * yol haritası Faz 3). Expo şablonu release'i debug anahtarıyla imzalıyor;
 * `android/` gitignore'da ve `npm run android:aab` `expo prebuild --clean`
 * ile başladığı için `build.gradle`'ı elle düzeltmek bir sonraki prebuild'de
 * kayboluyor -- kalıcı olmasının tek yolu bu plugin.
 *
 * Anahtar REPODA DEĞİL. Değerler her geliştiricinin kendi
 * `~/.gradle/gradle.properties` dosyasından okunuyor (Gradle bu dosyadaki
 * özellikleri her projeye veriyor):
 *
 *   EROUTE_UPLOAD_STORE_FILE=/mutlak/yol/eroute-upload.keystore
 *   EROUTE_UPLOAD_STORE_PASSWORD=...
 *   EROUTE_UPLOAD_KEY_ALIAS=...
 *   EROUTE_UPLOAD_KEY_PASSWORD=...
 *
 * `EROUTE_UPLOAD_STORE_FILE` tanımlı değilse release BUGÜNKÜ GİBİ debug
 * anahtarıyla imzalanır -- keystore'u olmayan makinede
 * `npx expo run:android --variant release` bozulmasın. Play debug imzalı
 * paketi reddeder; yüklemeden önce `jarsigner -verify -verbose -certs` ile
 * imzayı kontrol et (kararlar.md → "Android yayın imzası").
 *
 * NOT: CommonJS (.js) olmak zorunda -- bkz. withUserScriptSandboxingDisabled.js.
 */

const ISARET = 'EROUTE_UPLOAD_STORE_FILE';

const RELEASE_IMZASI = `        release {
            // E-Route upload anahtarı (plugins/withAndroidReleaseSigning.js).
            // Değerler ~/.gradle/gradle.properties'ten; yoksa release debug imzalı.
            if (findProperty('EROUTE_UPLOAD_STORE_FILE')) {
                storeFile file(findProperty('EROUTE_UPLOAD_STORE_FILE'))
                storePassword findProperty('EROUTE_UPLOAD_STORE_PASSWORD')
                keyAlias findProperty('EROUTE_UPLOAD_KEY_ALIAS')
                keyPassword findProperty('EROUTE_UPLOAD_KEY_PASSWORD')
            }
        }
`;

/**
 * `build.gradle` metnine release imzasını ekler. Saf, iki kez uygulanınca
 * dosyayı değiştirmez. Şablon beklenen biçimde değilse HATA verir: sessizce
 * debug imzalı paket üretmek, sorunu ancak Play yüklemesinde gösterirdi.
 */
function imzaEkle(gradle) {
  if (gradle.includes(ISARET)) return gradle;

  // Önce buildTypes: `signingConfigs`'e eklenecek `release {` bloğu bu aramayı
  // şaşırtmasın. `[^}]*?` bloğun dışına taşmıyor.
  const releaseTuru =
    /(buildTypes\s*\{[\s\S]*?release\s*\{[^}]*?)signingConfig signingConfigs\.debug/;
  if (!releaseTuru.test(gradle)) {
    throw new Error(
      'withAndroidReleaseSigning: build.gradle içinde buildTypes.release → "signingConfig signingConfigs.debug" bulunamadı; Expo şablonu değişmiş olabilir.',
    );
  }
  let sonuc = gradle.replace(
    releaseTuru,
    "$1signingConfig findProperty('EROUTE_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
  );

  const imzalar = /signingConfigs\s*\{\s*\n/;
  if (!imzalar.test(sonuc)) {
    throw new Error(
      'withAndroidReleaseSigning: build.gradle içinde "signingConfigs {" bulunamadı; Expo şablonu değişmiş olabilir.',
    );
  }
  sonuc = sonuc.replace(imzalar, (eslesme) => eslesme + RELEASE_IMZASI);
  return sonuc;
}

module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    config.modResults.contents = imzaEkle(config.modResults.contents);
    return config;
  });
};
module.exports.imzaEkle = imzaEkle;
