import type { ConfigContext, ExpoConfig } from 'expo/config';

const localNetworkDebugBuild = process.env.EROUTE_LOCAL_NETWORK_DEBUG === '1';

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
  plugins: [
    ...(config.plugins ?? []),
    [
      'expo-build-properties',
      {
        ios: {
          // Xcode'un canlı (incremental) build motoru, "Based on dependency
          // analysis" kapalı script fazlarını (CocoaPods'un XCFramework
          // kurulum scriptleri) app kodunu derlemeden ÖNCE çalıştırmıyor --
          // "module map file not found" hatasıyla defalarca yaşandı
          // (2026-09-15/16), yalnızca Xcode GUI'de; `xcodebuild` CLI hep
          // sorunsuz derledi. User Script Sandboxing bu script'lerin
          // dosya sistemine normal erişimini kısıtlayıp sıralamayı bozuyor;
          // kapatmak React Native + CocoaPods projelerinde bilinen düzeltme.
          userScriptSandboxing: false,
        },
      },
    ],
    // Özel yazı tiplerini native derlemeye gömer.
    'expo-font',
    // Destek e-postasını uygulamadan çıkmadan iOS'un native e-posta
    // penceresinde hazırlamak için gereken native modül.
    'expo-mail-composer',
    // Yazı tipleri yüklenene kadar açılış ekranını açık tutar. Görsel ve
    // zemin rengi olmadan bu eklenti Expo'nun varsayılan beyaz ekranını
    // kullanırdı -- burada tema tokenlarındaki `colors.paper` (bkz.
    // src/theme/index.ts) ile aynı açık ton veriliyor; logo bu zemin
    // için tasarlandı (2026-09-07, açık temalı logo).
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 300,
        resizeMode: 'contain',
        backgroundColor: '#F1F4F6',
      },
    ],
    // Konum izni metni burada tanımlanıyor: iOS izin penceresinde kullanıcıya
    // BU cümle gösteriliyor. Boş bırakılırsa Apple uygulamayı reddediyor.
    [
      'expo-location',
      {
        // iOS ön plan izni penceresinde gösterilen cümle bu:
        // NSLocationWhenInUseUsageDescription. Uygulama yalnızca ön planda
        // konum kullandığı için asıl gösterilen anahtar budur -- yalnızca
        // `locationAlwaysAndWhenInUsePermission` verilirse pencerede Expo'nun
        // İngilizce varsayılanı çıkıyor.
        locationWhenInUsePermission:
          'E-Route, sana en yakın şarj istasyonlarını gösterebilmek için konumunu kullanır.',
        // Arka plan konumu ve hareket aktivitesi kullanılmıyor. Expo Location
        // aksi belirtilmezse bu üç anahtara İngilizce varsayılan metin ekler;
        // false, App Store paketinde gereksiz izin beyanlarını kaldırır.
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        motionUsagePermission: false,
      },
    ],
    // Haritalar. iOS'ta Google Maps SDK'sı derlemeye YALNIZCA burada bir
    // anahtar verilirse bağlanıyor -- anahtar yoksa uygulama sessizce Apple
    // Maps'e düşer. Bu yüzden anahtar build zamanında dolu olmak zorunda.
    [
      'react-native-maps',
      {
        iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY_IOS,
      },
    ],
  ],
  ios: {
    ...config.ios,
    // DEĞİŞTİRME. App Store Connect kaydı bu kimlikle açıldı ve bir kaydın
    // bundle kimliği sonradan değiştirilemez. `/ios` .gitignore'da olduğu ve
    // `npm run ios` önce `preios` -> `expo prebuild` çalıştırdığı için Expo
    // her derlemede PRODUCT_BUNDLE_IDENTIFIER'ı BURADAN eziyor; Xcode'da elle
    // düzeltmek kalıcı olmaz. Android paketi (`com.eroute.app`) ayrı ve
    // bilinçli olarak farklı -- Play kaydı henüz yok.
    bundleIdentifier: 'com.eroutes.app',
    // Aynı kalıcılık tuzağı `bundleIdentifier` ile: Xcode'da Signing &
    // Capabilities'ten elle Team seçmek `npm run ios`'un tetiklediği bir
    // sonraki `expo prebuild`'de kayboluyor ("Signing for 'ERoute' requires
    // a development team" hatasıyla geri geliyor). Buraya sabitlenince Expo
    // her prebuild'de kendisi yazıyor. Değer, App Store dağıtım
    // sertifikasının Team ID'si (`security find-identity -v -p codesigning`
    // ile doğrulandı, 2026-09-10): Apple Distribution: Melik Mirza ÇELİK.
    appleTeamId: '2U56CW5JDG',
    // App Store Connect'e yüklenen HER build numarası tek kullanımlık --
    // aynısı ikinci kez kabul edilmiyor. Burada tanımlı olmazsa Expo prebuild
    // sırasında '1'e sıfırlıyor (Xcode'da elle artırmak da kalıcı olmuyor,
    // bir sonraki `npm run ios`'ta kaybolur -- bkz. kararlar.md "App Store'a
    // ilk yükleme"). Build 1, 2 ve 3 zaten yüklendi (2026-09-09, 2026-09-10,
    // 2026-09-11). Build 4'ün iki yükleme denemesi de Apple'ın sunucu
    // işlemesinde "Failed" oldu (2026-09-15, hata 90683 — eksik
    // NSMotionUsageDescription); yeni bir arşiv almadan önce bunu artır.
    buildNumber: '5',
    infoPlist: {
      ...config.ios?.infoPlist,
      // Uygulama yalnız iOS/Firebase/HTTPS'in standart ve muaf şifrelemesini
      // kullanıyor; özel/non-standard kriptografi içermiyor. Apple'ın her
      // yüklemede aynı ihracat sorularını sormaması için açıkça bildiriyoruz.
      ITSAppUsesNonExemptEncryption: false,
      // Uygulama hareket verisi KULLANMIYOR (`motionUsagePermission: false`,
      // yukarıdaki expo-location eklentisinde). Buna rağmen App Store
      // Connect binary'de Core Motion API'sine referans buldu ve build 4'ü
      // reddetti (hata 90683, 2026-09-15): "If you're using external
      // libraries or SDKs, they may reference APIs that require a purpose
      // string... a purpose string is still required" -- muhtemelen Google
      // Maps SDK ya da bir bağımlılık bu API'ye referans veriyor, kullanım
      // izni olmasa da anahtar zorunlu.
      NSMotionUsageDescription:
        'E-Route hareket verisi kullanmaz. Bu izin, uygulamanın bağlı olduğu bazı kütüphanelerin gerektirdiği zorunlu bir bildirimdir.',
      // iOS 14+ bunu istemeden gerçek cihaz Metro'ya (Mac'teki yerel IP,
      // 192.168.x.x) bağlanamıyor -- izin isteği bile çıkmadan istek
      // sessizce başarısız oluyor, uygulama "No script URL provided"
      // hatasıyla açılıyor (2026-09-10, gerçek cihazda görüldü). Simülatör
      // bu izne tabi değil, o yüzden şimdiye kadar fark edilmemişti.
      ...(localNetworkDebugBuild
        ? {
            NSLocalNetworkUsageDescription:
              'E-Route, geliştirme sırasında bilgisayarındaki Metro sunucusuna bağlanmak için yerel ağı kullanır.',
          }
        : {}),
    },
  },
  extra: {
    ...config.extra,
    // Harita ekranının, derlemede Google Maps SDK'sının BAĞLI OLUP OLMADIĞINI
    // öğrenebilmesi için. Anahtarın kendisini JS'e taşımıyoruz, sadece "var mı"
    // bilgisini. Anahtar boşken `PROVIDER_GOOGLE` çalışma anında uygulamayı
    // çökertiyor; bu bayrak sayesinde ekran çökmek yerine ne yapılacağını
    // anlatan bir mesaj gösterebiliyor.
    googleMapsIosConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY_IOS),
    googleMapsAndroidConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY_ANDROID),
  },
  android: {
    ...config.android,
    package: 'com.eroutes.app',
    config: {
      ...config.android?.config,
      googleMaps: {
        apiKey: process.env.GOOGLE_MAPS_API_KEY_ANDROID,
      },
    },
  },
});
