const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('mp4');

// Ensure .web.ts/.web.tsx files are picked up first on web builds
config.resolver.platforms = ['web', 'ios', 'android', 'native'];

module.exports = withUniwindConfig(config, {
  cssEntryFile: './src/global.css',
});
