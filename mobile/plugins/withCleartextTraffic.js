const { withAndroidManifest } = require("expo/config-plugins");

/**
 * Enables HTTP cleartext traffic on Android so standalone APKs can reach
 * local campus/LAN development backends (e.g. http://192.168.x.x:5000).
 */
module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (app && app.$) {
      app.$["android:usesCleartextTraffic"] = "true";
    }
    return mod;
  });
};
