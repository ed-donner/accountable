// ESLint for the frontend, the end-to-end tests and the config files.
// Recommended rules from typescript-eslint, React Hooks and jsx-a11y; Prettier owns the formatting.
import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/coverage/',
    'test-results/',
    'playwright-report/',
    'backend/',
    'course/',
    'community_contributions/',
    '.venv/',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['frontend/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['e2e/**/*.ts', '*.{ts,mjs,js}', 'frontend/*.ts', 'scripts/**/*.{mjs,js}'],
    languageOptions: { globals: globals.node },
  },
  {
    rules: {
      complexity: ['error', { max: 15 }],
    },
  },
  prettier,
])
