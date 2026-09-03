const tseslint = require('typescript-eslint');
const globals = require('globals');

module.exports = tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.expo/**',
      '**/backend/supabase/functions/**', // Deno ortamı — ayrı `deno check`/`deno lint` ile denetlenir
    ],
  },
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Metro/Jest bu dosyaları herhangi bir transform çalışmadan önce, düz
    // CommonJS olarak okur — `require()` burada bir kod kalitesi sorunu
    // değil, aracın kendi çalışma şekli.
    files: ['**/metro.config.js', '**/__mocks__/**/*.js', '**/jest.setup.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
);
