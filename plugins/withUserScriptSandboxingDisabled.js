const { withXcodeProject } = require('expo/config-plugins');

/**
 * Xcode 15+'nın "User Script Sandboxing" özelliği açıkken, CocoaPods'un
 * "Based on dependency analysis" kapalı script fazları (XCFramework kurulum
 * script'leri) Xcode'un CANLI (GUI) build motorunda doğru sırada
 * çalışmıyor -- "module map file not found" hatasıyla defalarca yaşandı
 * (2026-09-15/16, yalnızca Xcode GUI'de; `xcodebuild` CLI hiç etkilenmedi).
 * `expo-build-properties` bu ayarı desteklemiyor, o yüzden .pbxproj'daki her
 * build ayarına elle `ENABLE_USER_SCRIPT_SANDBOXING = NO` yazan bu ufak
 * plugin gerekti. `ios/` gitignore'da olduğu için bu, kalıcı olmasının tek
 * yolu -- Xcode'dan elle kapatmak bir sonraki `expo prebuild`'de kayboluyor.
 *
 * NOT: bu dosya CommonJS (.js) olmak zorunda -- Expo'nun config yükleyicisi
 * yalnızca `app.config.ts`'nin kendisini derliyor, yerel import'ları değil;
 * `.ts` uzantılı bir dosya `require()` ile bulunamıyor.
 */
module.exports = function withUserScriptSandboxingDisabled(config) {
  return withXcodeProject(config, (config) => {
    const xcodeProject = config.modResults;
    const configurations = xcodeProject.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configurations)) {
      const entry = configurations[key];
      if (entry && typeof entry === 'object' && entry.buildSettings) {
        entry.buildSettings.ENABLE_USER_SCRIPT_SANDBOXING = 'NO';
      }
    }
    return config;
  });
};
