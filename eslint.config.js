// https://docs.expo.dev/guides/using-eslint/
// Flat config (ESLint 9) using the Expo-recommended preset.
const expoConfig = require('eslint-config-expo/flat');

module.exports = [
  ...expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', '.expo/*'],
  },
];
