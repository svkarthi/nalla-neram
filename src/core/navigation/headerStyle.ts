import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

import { colors, fonts } from '../theme';

/** Shared temple-maroon header look with subtle gold hairline trim for every navigator. */
export const headerStyle = {
  headerStyle: {
    backgroundColor: colors.heroBg,
    borderBottomWidth: 2,
    borderBottomColor: colors.heroAccent,
  },
  headerTitleStyle: { fontFamily: fonts.bold, color: colors.heroText },
  headerTintColor: colors.heroText,
  headerShadowVisible: false,
};

/** Smooth horizontal push/pop transition with theme-matched backdrop to prevent white/dark flashes. */
export const stackTransitionOptions = (backgroundColor: string): NativeStackNavigationOptions => ({
  animation: 'slide_from_right',
  animationDuration: 220,
  freezeOnBlur: true,
  contentStyle: { backgroundColor },
});
