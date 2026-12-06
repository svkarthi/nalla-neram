import { colors, fonts } from '../theme';

/** Shared temple-maroon header look with subtle gold hairline trim for every navigator. */
export const headerStyle = {
  headerStyle: {
    backgroundColor: colors.heroBg,
    borderBottomWidth: 2,
    borderBottomColor: '#E2B45A',
  },
  headerTitleStyle: { fontFamily: fonts.bold, color: colors.heroText },
  headerTintColor: colors.heroText,
  headerShadowVisible: false,
};
