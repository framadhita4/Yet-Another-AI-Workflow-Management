import { tanstackConfig } from '@tanstack/eslint-config'
import pluginQuery from '@tanstack/eslint-plugin-query'

import { defineConfig } from 'eslint/config'
// @ts-ignore - Prettier recommended often lacks types
import prettierRecommended from 'eslint-plugin-prettier/recommended'
import reactHooks from 'eslint-plugin-react-hooks'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import globals from 'globals'

export default defineConfig([
  ...tanstackConfig,
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    // Define plugins so rules can reference them
    plugins: {
      'simple-import-sort': simpleImportSort,
      '@tanstack/query': pluginQuery,
      'react-hooks': reactHooks,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // --- React Hooks Rules ---
      ...reactHooks.configs.recommended.rules,

      // --- TypeScript Rules ---
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'warn',

      // --- Import Sorting ---
      'import/order': 'off',
      'sort-imports': 'off',
      'simple-import-sort/exports': 'error',
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            ['^\\u0000'],
            ['^react'],
            ['^@tanstack'],
            ['^@?\\w', '^react-', '^react-icons'],
            ['^#/'],
          ],
        },
      ],

      // --- React Hooks Rules ---
      'react-hooks/set-state-in-effect': 'off',

      // --- General Rules ---
      'no-plusplus': 'off',
      strict: 'off',
      'no-undef': 'off', // Typescript handles this, safe to turn off
      'no-undefined': 'off',
      'no-console': 'warn',
      'no-unused-vars': 'warn',
      'object-curly-spacing': ['error', 'always'],
      'object-curly-newline': 'off',
      'linebreak-style': 'off',
      'implicit-arrow-linebreak': 'off',
      // 'func-style': ['error', 'declaration'],
      camelcase: 'off',

      // --- Prettier Overrides ---
      'prettier/prettier': [
        'error',
        {
          endOfLine: 'auto',
        },
      ],
    },
  },

  // Type-aware linting only for TS/TSX (prevents project parsing errors for JS configs)
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Type-aware linting for local tooling configs (these are JS, so tsconfig must have allowJs)
  {
    files: ['eslint.config.js', 'prettier.config.js', 'vite.config.{js,mjs}'],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // 3. Prettier Config (Always Last)
  prettierRecommended,
])
