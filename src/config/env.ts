import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * JS tarafından okunan ortam değişkenleri, tek yerde ve tipli.
 *
 * Expo, `EXPO_PUBLIC_` ile başlayan değişkenleri derleme sırasında kodun içine
 * gömer. Gömme işleminin çalışması için `process.env.EXPO_PUBLIC_X` yazımının
 * BİREBİR böyle olması gerekir — `process.env[degisken]` gibi dinamik erişim
 * çalışmaz. Bu yüzden tüm okumalar burada, düz biçimde toplandı.
 *
 * UYARI: buraya konan hiçbir değer "gizli" değildir; uygulama paketini açan
 * herkes görebilir. Gerçekten gizli kalması gereken şeyler (ör. sunucu tarafı
 * anahtarlar) buraya değil, ileride bir backend'e konur.
 */
/**
 * `app.config.ts` içindeki `extra` bloğundan gelen değerler. Bunlar
 * `EXPO_PUBLIC_` değişkenlerinden farklı: JS paketine gömülmüyor, uygulamanın
 * manifestinden okunuyor. Derleme zamanına ait bilgileri (ör. bir native
 * anahtarın verilip verilmediğini) JS'e taşımanın yolu bu.
 */
const extra = (Constants.expoConfig?.extra ?? {}) as {
  googleMapsIosConfigured?: boolean;
  googleMapsAndroidConfigured?: boolean;
};

export const env = {
  googleMapsConfigured:
    Platform.OS === 'ios'
      ? extra.googleMapsIosConfigured === true
      : Platform.OS === 'android' && extra.googleMapsAndroidConfigured === true,
  /**
   * iOS derlemesine Google Maps SDK'sı bağlandı mı? `false` ise harita
   * `PROVIDER_GOOGLE` ile ÇİZİLMEMELİ — o durumda uygulama çöker.
   * Sebep: `.env` içindeki `GOOGLE_MAPS_API_KEY_IOS` boş bırakılmış demektir.
   */
  googleMapsIosConfigured: extra.googleMapsIosConfigured === true,
  googleDirectionsApiKey: process.env.EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY,
  /**
   * Self-host OSRM taban URL'si (rota-üzeri istasyon sapma hesabı, Spec 1).
   * OpenStreetMap yol verisi; istek başına ücretsiz. `kararlar.md` →
   * "Rota-üzeri istasyon". Boşsa `routeMatrix` sessizce heuristic'e düşer.
   */
  osrmUrl: process.env.EXPO_PUBLIC_OSRM_URL,
  /**
   * Şarj istasyonu verisinin birincil kaynağı (Faz 4).
   * Neden Open Charge Map değil: kararlar.md → "Faz 4 — veri kaynağı".
   */
  tomtomApiKey: process.env.EXPO_PUBLIC_TOMTOM_API_KEY,
  openChargeMapApiKey: process.env.EXPO_PUBLIC_OPEN_CHARGE_MAP_API_KEY,
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  },
} as const;

/**
 * Bir ortam değişkeninin dolu olduğundan emin ol.
 *
 * Değerleri modül yüklenirken değil, KULLANILDIĞI anda doğruluyoruz: aksi halde
 * `.env` henüz boşken (ör. Faz 0'da) uygulama hiç açılmazdı. Böylece eksik bir
 * anahtar, sadece ona ihtiyaç duyan ekranda anlaşılır bir hata veriyor.
 *
 * @example
 *   const key = requireEnv(env.openChargeMapApiKey, 'EXPO_PUBLIC_OPEN_CHARGE_MAP_API_KEY');
 */
export function requireEnv(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(
      `Eksik ortam değişkeni: ${name}. ` +
        `\`.env.example\` dosyasını \`.env\` olarak kopyalayıp değeri doldur, ` +
        `sonra Expo'yu önbelleği temizleyerek yeniden başlat: npm start -- --clear`,
    );
  }
  return value;
}
