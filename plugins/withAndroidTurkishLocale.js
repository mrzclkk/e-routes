const { withMainActivity } = require('expo/config-plugins');

/**
 * Android'de uygulama dilini Türkçe'ye sabitler (Android release öncesi son
 * kontrol, 2026-10-07).
 *
 * Neden: Android metin motoru, cihaz dili Türkçe değilse "fi" harf çiftini
 * ligatür olarak birleştiriyor ve ligatürdeki "i"nin noktası yok oluyor:
 * "Misafir" → "Misafır", "Yol Tarifi" → "Yol Tarifı" (Roboto, en-US cihaz).
 * Türkçe dil ayarında doğru şekilleniyor. Uygulama yalnız Türkçe, o yüzden
 * uygulama dili de Türkçe: `AppCompatDelegate.setApplicationLocales` (Android
 * 13+'da sistem ayarı olarak kalıcı, öncesinde işlem boyunca). Cihaz dili zaten
 * Türkçe ise ya da dil daha önce ayarlıysa hiçbir şey yapmaz — etkinlik
 * yalnız bir kez (ilk çalıştırmada) yeniden başlar.
 *
 * Çağrı `super.onCreate`'ten SONRA olmak zorunda: AppCompat'ın yerel yöneticisi
 * ancak etkinlik temsilcisi kurulunca bulunuyor; önce çağrılırsa sessizce
 * hiçbir şey yapmıyor (denendi). `android/` gitignore'da ve prebuild her şeyi
 * yeniden ürettiği için `MainActivity.kt`'yi elle düzeltmek kalıcı olmaz --
 * kalıcı yol bu plugin (bkz. withAndroidAlertDialog.js).
 *
 * NOT: CommonJS (.js) olmak zorunda -- bkz. withUserScriptSandboxingDisabled.js.
 */

const IMPORTLAR =
  'import androidx.appcompat.app.AppCompatDelegate\nimport androidx.core.os.LocaleListCompat\n';
const ISARET = 'AppCompatDelegate.setApplicationLocales';
const KANCA = '    super.onCreate(null)\n';
const BLOK = `${KANCA}    if (AppCompatDelegate.getApplicationLocales().isEmpty &&
        resources.configuration.locales.get(0).language != "tr") {
      AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags("tr"))
    }
`;

/**
 * `MainActivity.kt` metnine dili ekler. Saf ve iki kez uygulanınca aynı sonucu
 * verir. Beklenen satırlar yoksa HATA verir: sessizce atlamak sorunu ancak
 * cihazda gösterirdi.
 */
function dilEkle(kotlin) {
  if (kotlin.includes(ISARET)) return kotlin;
  if (!kotlin.includes(KANCA)) {
    throw new Error(
      'withAndroidTurkishLocale: MainActivity.kt içinde "super.onCreate(null)" bulunamadı; Expo şablonu değişmiş olabilir.',
    );
  }
  if (!kotlin.includes('import android.os.Bundle\n')) {
    throw new Error(
      'withAndroidTurkishLocale: MainActivity.kt içinde "import android.os.Bundle" bulunamadı; Expo şablonu değişmiş olabilir.',
    );
  }
  return kotlin
    .replace('import android.os.Bundle\n', `import android.os.Bundle\n\n${IMPORTLAR}`)
    .replace(KANCA, BLOK);
}

module.exports = function withAndroidTurkishLocale(config) {
  return withMainActivity(config, (config) => {
    if (config.modResults.language !== 'kt') {
      throw new Error(
        'withAndroidTurkishLocale: MainActivity Kotlin değil; plugin Kotlin bekliyor.',
      );
    }
    config.modResults.contents = dilEkle(config.modResults.contents);
    return config;
  });
};
module.exports.dilEkle = dilEkle;
