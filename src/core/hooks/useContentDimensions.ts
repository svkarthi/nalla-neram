import { useContext } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

export const MAX_CONTENT_WIDTH = 1120;
const zeroInsets = { left: 0, right: 0, top: 0, bottom: 0 };

export function useAndroidInsets() {
  const insets = useContext(SafeAreaInsetsContext);
  return Platform.OS === 'android' && insets ? insets : zeroInsets;
}

/** Mirror the app shell when choosing breakpoints or sizing a diagram. */
export function useContentDimensions() {
  const window = useWindowDimensions();
  const { left, right } = useAndroidInsets();
  const width = Platform.OS === 'android' || Platform.OS === 'web'
    ? Math.min(MAX_CONTENT_WIDTH, window.width - left - right)
    : window.width;
  return { ...window, width };
}
