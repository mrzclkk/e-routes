const { withMainApplication } = require('expo/config-plugins');

/**
 * Android'de uygulamayı sistem teması ne olursa olsun AÇIK temada çalıştırır
 * (Android son kontrol H4, 2026-10-08).
 *
 * Neden: uygulamanın arayüzü yalnız açık tema (`app.json` → `userInterfaceStyle:
 * light`) ama Android'de bu ayar tek başına işlemiyor (prebuild uyarısı:
 * "Install expo-system-ui"). Sistem koyuyken yerel parçalar koyuya dönüyordu:
 * Google haritası (teal zemin), `Alert` kutuları. `AppTheme` `DayNight` olduğu
 * için etkinlik teması da koyu kolla çözülüyordu.
 *
 * `expo-system-ui` DENENDİ, yetmedi: aynı çağrıyı (`setDefaultNightMode(NO)`)
 * etkinliğin `onCreate`'inde yapıyor. O sırada etkinlik teması zaten koyu çözülmüş;
 * `uiMode` açık görünüyor ama tema koyu kalıyor. React Native uyarı başlığını
 * etkinlik bağlamıyla şişiriyor (`AlertFragment`) → başlık beyaz yazı üstüne beyaz
 * zemin, görünmez (ekran görüntüsüyle ölçüldü). Doğru yer HİÇBİR etkinlik
 * yaratılmadan önce: `Application.onCreate`. Böylece etkinlik baştan açık temayla
 * kuruluyor, yeniden başlatma da gerekmiyor.
 *
 * Bu plugin haritayı çözmez: harita görünümü etkinliğin değil uygulama bağlamının
 * yapılandırmasını okuyor → `MapView`'a `userInterfaceStyle="light"` (bkz.
 * src/theme/mapStyle.ts → `haritaRenkSemasi`). İkisi birlikte gerekli.
 *
 * `android/` gitignore'da ve prebuild her şeyi yeniden ürettiği için
 * `MainApplication.kt`'yi elle düzeltmek kalıcı olmaz -- kalıcı yol bu plugin
 * (bkz. withAndroidTurkishLocale.js).
 *
 * NOT: CommonJS (.js) olmak zorunda -- bkz. withUserScriptSandboxingDisabled.js.
 */

const IMPORT = 'import androidx.appcompat.app.AppCompatDelegate\n';
const ISARET = 'AppCompatDelegate.setDefaultNightMode';
const KANCA = '  override fun onCreate() {\n    super.onCreate()\n';
const BLOK = `${KANCA}    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO)\n`;
const IMPORT_KANCASI = 'import android.content.res.Configuration\n';

/**
 * `MainApplication.kt` metnine açık temayı ekler. Saf ve iki kez uygulanınca aynı
 * sonucu verir. Beklenen satırlar yoksa HATA verir: sessizce atlamak sorunu ancak
 * cihazda gösterirdi.
 */
function acikTemaEkle(kotlin) {
  if (kotlin.includes(ISARET)) return kotlin;
  if (!kotlin.includes(KANCA)) {
    throw new Error(
      'withAndroidLightTheme: MainApplication.kt içinde "override fun onCreate() { super.onCreate()" bulunamadı; Expo şablonu değişmiş olabilir.',
    );
  }
  if (!kotlin.includes(IMPORT_KANCASI)) {
    throw new Error(
      'withAndroidLightTheme: MainApplication.kt içinde "import android.content.res.Configuration" bulunamadı; Expo şablonu değişmiş olabilir.',
    );
  }
  return kotlin.replace(IMPORT_KANCASI, `${IMPORT_KANCASI}\n${IMPORT}`).replace(KANCA, BLOK);
}

module.exports = function withAndroidLightTheme(config) {
  return withMainApplication(config, (config) => {
    if (config.modResults.language !== 'kt') {
      throw new Error(
        'withAndroidLightTheme: MainApplication Kotlin değil; plugin Kotlin bekliyor.',
      );
    }
    config.modResults.contents = acikTemaEkle(config.modResults.contents);
    return config;
  });
};
module.exports.acikTemaEkle = acikTemaEkle;
