// Expo metro config — adds .wasm as an asset type so expo-sqlite's web worker
// can resolve wa-sqlite.wasm when bundling for web (used for store screenshots).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes('wasm')) {
  config.resolver.assetExts.push('wasm');
}

module.exports = config;
