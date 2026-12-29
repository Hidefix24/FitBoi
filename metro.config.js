const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Mouvements 3D de assets/movements.
config.resolver.assetExts.push('bin');

module.exports = config;
