const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

/**
 * iOS 27, UIScene yaşam döngüsüne geçmemiş uygulamaları AÇILIŞTA kapatıyor
 * (`_UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`,
 * EXC_BREAKPOINT). TestFlight build 3 ve 5, iOS 27.0 cihazda 1 saniyede
 * çöktü (2026-09-17). iOS 26 simülatörü yalnız uyarı verdiği için orada
 * görünmüyordu.
 *
 * Expo SDK 57 gereken sınıfı (`ExpoAppSceneDelegate`, ObjC adı
 * `EXExpoAppSceneDelegate`) taşıyor ama prebuild şablonu hâlâ pencereyi
 * AppDelegate'te kuruyor. `ios/` gitignore'da olduğundan kalıcı yol bu plugin:
 *
 * 1. Info.plist'e `UIApplicationSceneManifest` ekler → UIKit sahneyi
 *    `EXExpoAppSceneDelegate` ile bağlar; pencereyi o kurar, React Native'i
 *    o başlatır.
 * 2. AppDelegate'i `ExpoReactNativeFactoryProvider` yapar (sahne delegesi
 *    fabrikayı buradan alıyor) ve şablonun `UIWindow(frame:)` +
 *    `startReactNative` bloğunu siler — yoksa React Native iki kez başlar.
 */
const WINDOW_BLOCK =
  /#if os\(iOS\) \|\| os\(tvOS\)\s*\n\s*window = UIWindow\(frame: UIScreen\.main\.bounds\)[\s\S]*?#endif\n?/;

module.exports = function withSceneLifecycle(config) {
  config = withInfoPlist(config, (config) => {
    config.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: 'EXExpoAppSceneDelegate',
          },
        ],
      },
    };
    return config;
  });

  return withAppDelegate(config, (config) => {
    if (config.modResults.language !== 'swift') {
      throw new Error('withSceneLifecycle: yalnız Swift AppDelegate destekleniyor.');
    }
    let src = config.modResults.contents;
    if (!src.includes('ExpoReactNativeFactoryProvider')) {
      src = src.replace(
        'class AppDelegate: ExpoAppDelegate {',
        'class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {',
      );
      if (!WINDOW_BLOCK.test(src)) {
        throw new Error(
          'withSceneLifecycle: AppDelegate şablonunda pencere bloğu bulunamadı — Expo şablonu değişmiş olabilir, plugin güncellenmeli.',
        );
      }
      src = src.replace(WINDOW_BLOCK, '');
    }
    config.modResults.contents = src;
    return config;
  });
};
