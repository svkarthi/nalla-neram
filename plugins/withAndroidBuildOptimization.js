const { withGradleProperties } = require('expo/config-plugins');

/**
 * Speed up native Android CI builds and reduce binary size.
 *
 * Reanimated / Hermes native C++ is otherwise compiled for x86 and x86_64 too,
 * even though those ABIs are only needed by emulators. Real phones and tablets
 * are covered by arm64-v8a and armeabi-v7a.
 */
module.exports = function withAndroidBuildOptimization(config) {
  return withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const setProp = (key, value) => {
      const existing = props.find((p) => p.type === 'property' && p.key === key);
      if (existing) existing.value = value;
      else props.push({ type: 'property', key, value });
    };

    setProp('reactNativeArchitectures', 'arm64-v8a,armeabi-v7a');
    setProp('org.gradle.caching', 'true');
    setProp('org.gradle.parallel', 'true');
    return cfg;
  });
};
