// ESLint covers React/React Native/Expo-specific rules; oxlint (run first, see `pnpm lint`)
// covers the general correctness rules, and eslint-plugin-oxlint turns off the overlap.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const oxlint = require('eslint-plugin-oxlint');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'ios/*', 'android/*', 'src/lib/database.types.ts'],
  },
  ...oxlint.buildFromOxlintConfigFile('./.oxlintrc.json'),
]);
