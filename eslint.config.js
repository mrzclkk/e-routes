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
]);
