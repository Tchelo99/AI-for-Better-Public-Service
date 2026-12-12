// Keep Metro away from the API server's packages and test reports (the app only imports api/data/mock-data.json).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const extra = [/[\\/]api[\\/]node_modules[\\/].*/, /[\\/]api[\\/]tests[\\/]reports[\\/].*/];
config.resolver.blockList = [].concat(config.resolver.blockList || [], extra);

module.exports = config;
