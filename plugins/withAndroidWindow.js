const { withAndroidStyles } = require('expo/config-plugins');

// Expo adds these legacy colour attributes during prebuild. The system owns
// the transparent bars on Android 15+, and React Native enables edge-to-edge
// for older Android versions. App content handles insets independently.
function withAndroidWindow(config) {
  return withAndroidStyles(config, cfg => {
    const theme = cfg.modResults.resources.style?.find(style => style.$.name === 'AppTheme');
    if (theme?.item) {
      theme.item = theme.item.filter(({ $ }) =>
        $.name !== 'android:statusBarColor' && $.name !== 'android:navigationBarColor');
    }
    return cfg;
  });
}

module.exports = withAndroidWindow;
