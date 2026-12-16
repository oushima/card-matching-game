import js from '@eslint/js'
import globals from 'globals'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist/', 'output/', '.hallmark/', '.playwright-cli/']),
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2026 },
    rules: {
      eqeqeq: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'no-console': 'error',
    },
  },
  {
    files: ['static/js/**/*.js', 'test/browser.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['test/**/*.js', 'tools/**/*.js'],
    languageOptions: { globals: globals.node },
  },
])
