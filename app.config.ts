import type { ConfigContext, ExpoConfig } from 'expo/config';
import withSceneLifecycle from './plugins/withSceneLifecycle';
import withUserScriptSandboxingDisabled from './plugins/withUserScriptSandboxingDisabled';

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
export default ({ config }: ConfigContext): ExpoConfig =>
  // Xcode GUI'nin tekrarlayan "module map file not found" hatasının kalıcı
  // düzeltmesi bu sarmalama -- bkz. plugins/withUserScriptSandboxingDisabled.ts.
  // Bir config plugin `plugins` dizisine değil, üretilen config nesnesini
  // dönüştürerek uygulanır; `expo-build-properties` bu ayarı (User Script
  // Sandboxing) desteklemediği için kendi ufak plugin'imiz gerekti.
  // iOS 27 sahne (UIScene) yaşam döngüsü zorunluluğu -- bkz.
  // plugins/withSceneLifecycle.js. Olmadan uygulama iOS 27'de açılışta çöküyor.
  withSceneLifecycle(
    withUserScriptSandboxingDisabled({
      ...config,
      name: config.name ?? 'E-Route',
      slug: config.slug ?? 'e-route',
      plugins: [
        ...(config.plugins ?? []),
        // Özel yazı tiplerini native derlemeye gömer.
        'expo-font',
        // Play'e giden release'i upload anahtarıyla imzalar (Android Faz 3);
        // anahtar repoda değil, ~/.gradle/gradle.properties'te. Yoksa release
        // eskisi gibi debug imzalı. Bkz. plugins/withAndroidReleaseSigning.js.
        './plugins/withAndroidReleaseSigning',
        // Android `Alert.alert` düğmeleri BÜYÜK HARFE çevrilmesin (en-US cihazda
        // "NAVIGASYONU BAŞLAT"); bkz. plugins/withAndroidAlertDialog.js.
        './plugins/withAndroidAlertDialog',
        // Android uygulama dili Türkçe'ye sabit: en-US cihazda "fi" ligatürü "i"nin
        // noktasını yiyordu ("Misafır"); bkz. plugins/withAndroidTurkishLocale.js.
        './plugins/withAndroidTurkishLocale',
        // Android'de uygulama sistem koyuyken de AÇIK temada kalır (harita, uyarı kutusu
        // başlığı koyuya dönüyordu); `Application.onCreate`'te, etkinlikten ÖNCE.
        // `expo-system-ui` yetmedi; bkz. plugins/withAndroidLightTheme.js.
        './plugins/withAndroidLightTheme',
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
            // Android 12+ sistem açılış ekranı simgeyi DAİRE içine kırpıyor: geniş
            // logo ("e-route", slogan) kesilip bozuk görünüyordu. Android'de native
            // ekran yalnız zemin rengi (saydam simge); logoyu `AcilisAnimasyonu`
            // JS'te yumuşak girişle çiziyor.
            android: { image: './assets/splash-android-bos.png' },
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
            // `false` verilirse eklenti NSMotionUsageDescription anahtarını
            // Info.plist'ten SİLİYOR (bkz. expo-location plugin kaynağı) --
            // uygulama hareket verisi kullanmasa da bir bağımlılık (muhtemelen
            // Google Maps SDK) Core Motion API'sine referans veriyor ve Apple'ın
            // statik analizi anahtarı yine de zorunlu kılıyor (hata 90683,
            // build 4 reddi, 2026-09-15). String vermek eklentinin anahtarı
            // doğru şekilde eklemesini sağlıyor.
            motionUsagePermission:
              'E-Route hareket verisi kullanmaz. Bu izin, uygulamanın bağlı olduğu bazı kütüphanelerin gerektirdiği zorunlu bir bildirimdir.',
          },
        ],
        // Haritalar. iOS'ta Google Maps SDK'sı derlemeye YALNIZCA burada bir
        // anahtar verilirse bağlanıyor -- anahtar yoksa uygulama sessizce Apple
        // Maps'e düşer. Bu yüzden anahtar build zamanında dolu olmak zorunda.
        [
          'react-native-maps',
          {
            iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY_IOS,
            // Android'de de ZORUNLU: bu eklenti `androidGoogleMapsApiKey`
            // verilmezse manifest'teki `com.google.android.geo.API_KEY`'i
            // SİLİYOR -- aşağıdaki `android.config.googleMaps.apiKey`'den
            // gelen dahil. Olmadan Android'de harita zemini boş (2026-09-24).
            androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY_ANDROID,
          },
        ],
        // Android gezinme çubuğu — sürüş ekranı gece koyu haritada varsayılan
        // açık çubukla çakışıyordu (uygulama denetimi 2026-09-28, D4).
        // `NavigationBar.setStyle` yalnız `enforceContrast: false` iken
        // etkili oluyor (Expo SDK 57 belgesi); kontrastı biz `koyu`
        // durumunda kendi rengimizle sağlıyoruz (bkz. NavScreen).
        ['expo-navigation-bar', { enforceContrast: false }],
      ],
      ios: {
        ...config.ios,
        // DEĞİŞTİRME. App Store Connect kaydı bu kimlikle açıldı ve bir kaydın
        // bundle kimliği sonradan değiştirilemez. `/ios` .gitignore'da olduğu ve
        // `npm run ios` önce `preios` -> `expo prebuild` çalıştırdığı için Expo
        // her derlemede PRODUCT_BUNDLE_IDENTIFIER'ı BURADAN eziyor; Xcode'da elle
        // düzeltmek kalıcı olmaz. Android paketi de aynı (`com.eroutes.app`,
        // aşağıdaki `android` bloğu; karar 2026-09-24, kararlar.md → "Android").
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
        // NSMotionUsageDescription). Build 5 iOS 27'de açılışta çöktü (UIScene,
        // 2026-09-17, bkz. plugins/withSceneLifecycle.js); yeni bir arşiv almadan
        // önce bunu artır. Build 6 = 1.0.0. App Store Connect'te 1.1.0 (7) zaten
        // yayında (6 Ekim 2026'da yüklendi; repoya yansımamıştı), bu yüzden 1.1.1
        // (2026-10-11) 8 ile gidiyor: farklı sürümde aynı numara kabul edilir ama
        // TestFlight'ta karışıklık çıkmasın diye numara geri gitmiyor. 1.1.1 (8)
        // yüklenmiş arşiv 13 Ekim değişikliklerinden ÖNCEKİydi; 1.1.2 (2026-10-20)
        // 9 ile gidiyor.
        buildNumber: '9',
        infoPlist: {
          ...config.ios?.infoPlist,
          // Uygulama yalnız iOS/Firebase/HTTPS'in standart ve muaf şifrelemesini
          // kullanıyor; özel/non-standard kriptografi içermiyor. Apple'ın her
          // yüklemede aynı ihracat sorularını sormaması için açıkça bildiriyoruz.
          ITSAppUsesNonExemptEncryption: false,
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
        // DEĞİŞTİRME (Play'e ilk yüklemeden sonra kalıcı). iOS bundle kimliğiyle
        // bilerek aynı -- karar 2026-09-24, kararlar.md → "Android". Maps Android
        // anahtarının kısıtı da bu ada + imza SHA-1'lerine bağlı; ad değişirse
        // harita zemini boş kalır (iOS'ta 2026-09-10'da yaşandı).
        package: 'com.eroutes.app',
        // Play'e yüklenen HER paket tek kullanımlık ve bir öncekinden büyük
        // olmalı -- iOS `buildNumber`'ın Android karşılığı, ondan bağımsız
        // ilerler (`version` iki platformda ortak). Tanımlı olmazsa Expo
        // prebuild'de 1 yazıyor; `build.gradle`'da elle artırmak kalıcı olmaz.
        // Her Play yüklemesinden önce artır.
        versionCode: 3,
        // Expo şablonu `true` veriyor: AsyncStorage'daki Firebase oturumu dahil
        // uygulama verisi Google yedeğine ve cihaz aktarımına giriyordu (Android
        // fark listesi N11). Play'deki Veri güvenliği formunun yedekleme
        // cevabı da buna bağlı.
        allowBackup: false,
        // Expo şablonu ve `expo-file-system` bu izinleri kendiliğinden ekliyor;
        // uygulama hiçbirini kullanmıyor. SYSTEM_ALERT_WINDOW ("diğer
        // uygulamaların üstünde göster") Play'de hassas izin; depolama izinleri
        // Veri güvenliği formunu gereksiz yere şişiriyor. WorkManager'ın normal
        // izinleri (WAKE_LOCK, RECEIVE_BOOT_COMPLETED...) BİLEREK engellenmiyor
        // -- kullanıcıya sorulmuyorlar, engellemek WorkManager'ı bozabilir.
        // Liste: docs/android-fark-listesi.md → "Manifest izinleri".
        blockedPermissions: [
          'android.permission.SYSTEM_ALERT_WINDOW',
          'android.permission.READ_EXTERNAL_STORAGE',
          'android.permission.WRITE_EXTERNAL_STORAGE',
        ],
        config: {
          ...config.android?.config,
          googleMaps: {
            apiKey: process.env.GOOGLE_MAPS_API_KEY_ANDROID,
          },
        },
      },
    }),
  );
