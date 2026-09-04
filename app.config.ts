import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dinamik Expo yapılandırması.
 *
 * Statik ayarlar (isim, ikon, yönlendirme...) `app.json` içinde duruyor; Expo onu
 * okuyup buraya `config` olarak veriyor. Bu dosyanın tek işi: `.env` dosyasındaki
 * API anahtarlarını yapılandırmaya enjekte etmek. Böylece anahtarlar koda ve
 * repoya girmiyor, sadece herkesin kendi makinesindeki `.env` dosyasında yaşıyor.
 *
 * Buradaki `process.env` değişkenleri `EXPO_PUBLIC_` ön eki TAŞIMIYOR: bunlar
 * yalnızca yapılandırma üretilirken (build zamanında) okunuyor, JavaScript
 * paketine gömülmüyor. JS tarafından okunması gereken anahtarlar için
 * `src/config/env.ts` dosyasına bak.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'E-Route',
  slug: config.slug ?? 'e-route',
  // expo-font: özel yazı tiplerini native derlemeye gömer.
  // expo-splash-screen: yazı tipleri yüklenene kadar açılış ekranını açık tutar.
  plugins: [...(config.plugins ?? []), 'expo-font', 'expo-splash-screen'],
  ios: {
    ...config.ios,
    bundleIdentifier: 'com.eroute.app',
    config: {
      // react-native-maps'in iOS'ta Google Maps kullanabilmesi için (Faz 3).
      googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY_IOS,
    },
  },
  android: {
    ...config.android,
    package: 'com.eroute.app',
    config: {
      googleMaps: {
        apiKey: process.env.GOOGLE_MAPS_API_KEY_ANDROID,
      },
    },
  },
});
