const { withAndroidStyles } = require('expo/config-plugins');

/**
 * Android'de `Alert.alert` düğmelerinin BÜYÜK HARFE çevrilmesini kapatır
 * (uygulama denetimi D7, 2026-09-28).
 *
 * AppCompat uyarı düğmeleri `textAllCaps` ile cihazın diline göre büyük harfe
 * çeviriyor. Cihaz dili Türkçe değilse Türkçe İ kuralı uygulanmıyor:
 * "Navigasyonu başlat" → "NAVIGASYONU BAŞLAT", "Giriş yap" → "GIRIŞ YAP".
 * Uygulamada 19 `Alert.alert` çağrısı var; hepsini tek yerden düzeltmek için
 * uyarı penceresi temasını `AppTheme` üstünden değiştiriyoruz. `android/`
 * gitignore'da ve prebuild her şeyi yeniden ürettiği için `styles.xml`'i elle
 * düzeltmek kalıcı olmaz -- kalıcı yol bu plugin (bkz.
 * withAndroidReleaseSigning.js).
 *
 * NOT: CommonJS (.js) olmak zorunda -- bkz. withUserScriptSandboxingDisabled.js.
 */

const TEMA = 'AppAlertDialog';
const DUGME = 'AppAlertDialogButton';

function ogeEkle(stil, ad, deger) {
  stil.item = stil.item ?? [];
  const var_ = stil.item.find((o) => o.$.name === ad);
  if (var_) var_._ = deger;
  else stil.item.push({ $: { name: ad }, _: deger });
}

function stilBul(stiller, ad) {
  return stiller.resources.style.find((s) => s.$.name === ad);
}

function stilVarsaGuncelleYoksaEkle(stiller, ad, parent) {
  let stil = stilBul(stiller, ad);
  if (!stil) {
    stil = { $: { name: ad, parent } };
    stiller.resources.style.push(stil);
  }
  return stil;
}

/**
 * Ayrıştırılmış `styles.xml`'e uyarı penceresi stilini ekler. Saf ve iki kez
 * uygulanınca aynı sonucu verir. `AppTheme` yoksa HATA verir: sessizce eski
 * (büyük harfli) davranışa dönmek sorunu ancak cihazda gösterirdi.
 */
function stilEkle(stiller) {
  stiller.resources.style = stiller.resources.style ?? [];
  const appTheme = stilBul(stiller, 'AppTheme');
  if (!appTheme) {
    throw new Error(
      'withAndroidAlertDialog: styles.xml içinde "AppTheme" stili bulunamadı; Expo şablonu değişmiş olabilir.',
    );
  }

  const dugme = stilVarsaGuncelleYoksaEkle(
    stiller,
    DUGME,
    'Widget.AppCompat.Button.ButtonBar.AlertDialog',
  );
  // İki öznitelik: AppCompat düğmeleri `textAllCaps`'i (app ad alanı), platform
  // düğmeleri `android:textAllCaps`'i okuyor.
  ogeEkle(dugme, 'textAllCaps', 'false');
  ogeEkle(dugme, 'android:textAllCaps', 'false');

  const tema = stilVarsaGuncelleYoksaEkle(stiller, TEMA, 'Theme.AppCompat.DayNight.Dialog.Alert');
  ogeEkle(tema, 'buttonBarButtonStyle', `@style/${DUGME}`);

  ogeEkle(appTheme, 'alertDialogTheme', `@style/${TEMA}`);
  return stiller;
}

module.exports = function withAndroidAlertDialog(config) {
  return withAndroidStyles(config, (config) => {
    config.modResults = stilEkle(config.modResults);
    return config;
  });
};
module.exports.stilEkle = stilEkle;
