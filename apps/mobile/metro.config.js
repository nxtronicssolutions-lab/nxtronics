const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const workspace = path.resolve(__dirname, '../..');
// Keep sibling workspaces visible when native bundling uses the app as its server root.
config.watchFolders = [...new Set([...config.watchFolders, workspace])];
module.exports = config;
