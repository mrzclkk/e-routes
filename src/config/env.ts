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
export const env = {
  googleDirectionsApiKey: process.env.EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY,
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
