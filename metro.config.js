const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Shim isomorphic-webcrypto — it crashes in Android WebView by setting
// navigator.userAgent on a read-only getter. In WebView, native crypto
// is available, so we re-export it directly.
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  'isomorphic-webcrypto': path.resolve(__dirname, 'shims/isomorphic-webcrypto.js'),
};

// Fallback .js imports to .ts files
config.resolver.sourceExts = [...(config.resolver.sourceExts || []), 'mjs', 'cjs'];

// React Native condition for package.json exports
config.resolver.unstable_conditionNames = [
  'react-native',
  'browser',
  'require',
];

module.exports = config;
