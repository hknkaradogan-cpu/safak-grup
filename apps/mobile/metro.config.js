// Ortak fiyat motoru (packages/pricing) mobil uygulamada da kullanılır.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const root = path.resolve(__dirname, "../..");
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.join(root, "packages")];
config.resolver.nodeModulesPaths = [path.join(__dirname, "node_modules")];
config.resolver.unstable_enableSymlinks = true;
module.exports = config;
