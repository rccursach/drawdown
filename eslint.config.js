import vue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

// Dependencies point inward: ui -> application -> domain.
// Infrastructure implements the interfaces declared in application.
const frameworks = ['vue', 'vue-*', 'pinia', 'dexie']
const layer = (name, forbiddenLayers, forbiddenPackages = []) => ({
  files: [`src/${name}/**/*.{ts,vue}`],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: [
        ...forbiddenLayers.map((other) => ({
          group: [`**/${other}`, `**/${other}/**`],
          message: `${name} must not import from ${other}.`,
        })),
        ...forbiddenPackages.map((pkg) => ({ group: [pkg], message: `${name} must not use ${pkg}.` })),
      ],
    }],
    'no-restricted-globals': name === 'infrastructure'
      ? 'off'
      : ['error', 'localStorage', 'sessionStorage', 'indexedDB'],
  },
})

export default tseslint.config(
  { ignores: ['dist', 'test-results', 'playwright-report'] },
  ...tseslint.configs.recommended,
  ...vue.configs['flat/essential'],
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: tseslint.parser } } },
  layer('domain', ['application', 'infrastructure', 'ui'], frameworks),
  layer('application', ['infrastructure', 'ui'], frameworks),
  layer('infrastructure', ['ui'], ['vue', 'vue-*', 'pinia']),
  layer('ui', ['infrastructure'], ['dexie']),
)
