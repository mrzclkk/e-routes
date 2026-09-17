// ESLint "flat config" (ESLint 9). Kurallar iki katmandan geliyor:
//   1. eslint-config-expo  -> React Native / Expo için doğru kurallar
//   2. eslint-config-prettier -> biçimlendirmeyle ilgili ESLint kurallarını KAPATIR,
//      çünkü biçimlendirmeyi Prettier yapıyor (ikisi çakışmasın diye).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    // `.claude/` — Claude Code'un çalışma alanı (worktree'ler dahil); repo kodu değil.
    ignores: ['node_modules/', '.expo/', 'dist/', 'web-build/', 'ios/', 'android/', '.claude/'],
  },
  {
    // V2: dokunulabilen HER öğe `@/components/PressableScale` kullanır — yaylı
    // ölçek/solma + haptic (spec K8). Bu dosya kalkınca proje çapında zorunlu.
    files: ['src/screens/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    ignores: [
      'src/components/PressableScale.tsx',
      // v1 ekranları — B10 temizliğinde silinecek, dönüştürmeye değmiyor.
      'src/screens/MapScreen.tsx',
      'src/screens/RouteScreen.tsx',
      'src/screens/StationsScreen.tsx',
      'src/screens/ProfileScreen.tsx',
      'src/components/DestinationBar.tsx',
      'src/components/MapControls.tsx',
      'src/components/RoutePlanSheet.tsx',
      'src/components/RouteStationList.tsx',
      'src/components/StationListItem.tsx',
      'src/components/OptionRow.tsx',
      'src/components/ChipSelect.tsx',
      'src/components/PlaceResultList.tsx',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: [
                'Pressable',
                'TouchableOpacity',
                'TouchableHighlight',
                'TouchableWithoutFeedback',
              ],
              message:
                'V2: dokunulabilen her öğe @/components/PressableScale kullanır (animasyon + haptic, spec K8).',
            },
          ],
        },
      ],
    },
  },
]);
