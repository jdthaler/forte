// eslint.config.mjs: the linter's rules (npm run lint), for every script in the repository.
//
// ESLint's own recommended set and a few more: what is likely a mistake (a name never defined or
// never used, a case that can't be reached), not how the code is laid out. What is off is off for
// the reason beside it.

import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['**/node_modules/', 'native/build/'] },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { globals: { ...globals.browser, ...globals.audioWorklet } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      // an argument before one that is used, a caught error nobody reads, and what is taken out of an object to leave the rest
      'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none', ignoreRestSiblings: true }],
      eqeqeq: ['error', 'smart'],
      'no-var': 'error',
      'no-self-compare': 'error',
      'array-callback-return': 'error',
      'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error', // no text run as code
      'no-irregular-whitespace': ['error', { skipTemplates: true }], // a no-break space before a unit is meant
      'no-useless-assignment': 'off', // a starting value that every path replaces does no harm
      'no-loss-of-precision': 'off', // reference values are written with every digit their source gives
      'no-control-regex': 'off',
      'no-regex-spaces': 'off',
      'no-sparse-arrays': 'off', // a table counted from 1
    },
  },
  { files: ['shared/wasm.js', 'test/**', 'tools/**', 'native/**'], languageOptions: { globals: globals.node } }, // (shared/wasm.js loads in Node too)
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  { files: ['shared/boot.js'], languageOptions: { sourceType: 'script' }, rules: { 'no-var': 'off' } }, // (it must run where the modules can't)
  { files: ['native/tests/node-env.js'], languageOptions: { sourceType: 'script', globals: { Module: 'readonly', ENV: 'readonly' } } }, // Emscripten's
];
