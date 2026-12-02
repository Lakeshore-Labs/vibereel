// pnpm lint: typescript-eslint's strict and stylistic type-checked rules, and React's hook rules, over our own code.
import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default defineConfig(
  { ignores: ['.agents', '.claude', 'dist', 'node_modules', 'templates', 'src/components/snap-cn', 'src/lib/snap-cn-ui', 'board/src/components/ui', 'board/src/components/theme-provider.tsx', '**/*.d.mts'] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  reactHooks.configs.flat['recommended-latest'],
  {
    languageOptions: { parserOptions: { project: ['./tsconfig.json', './tsconfig.node.json'], tsconfigRootDir: import.meta.dirname } },
    rules: {
      // The codebase writes object types as `type` aliases, which intersect and infer from zod the same way.
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      // Numbers in messages and paths read fine; objects, undefined and the like still fail.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // An empty string (an unset env var, a blank message) falls back like undefined does.
      '@typescript-eslint/prefer-nullish-coalescing': ['error', { ignorePrimitives: { string: true } }],
      // Compile-time checks are unused `_` types; `{ drop, ...rest }` is how a key is left out.
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_', ignoreRestSiblings: true }],
      // Remotion's Easing is a class of static functions, passed around as `Easing.out(Easing.cubic)` by design.
      '@typescript-eslint/unbound-method': ['error', { ignoreStatic: true }],
    },
  },
  // The board's page (board/), a Vite app with its own tsconfigs; its shadcn components are vendored, like snapcn's.
  { files: ['board/**/*.{ts,tsx}'], languageOptions: { parserOptions: { project: ['./board/tsconfig.app.json', './board/tsconfig.node.json'], tsconfigRootDir: import.meta.dirname } } },
  // The plain-JS scripts and tests, and the fixture films the package test copies into a consumer, are not in a tsconfig.
  { files: ['**/*.mjs', 'tests/fixtures/*.tsx'], extends: [tseslint.configs.disableTypeChecked], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
)
