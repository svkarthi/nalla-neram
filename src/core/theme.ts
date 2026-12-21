import { Platform, type ViewStyle } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ThemePalette = {
  bg: string;
  surface: string;
  card: string;
  primary: string;
  onPrimary: string;
  primaryDark: string;
  primaryBg: string;
  heroBg: string;
  heroSurface: string;
  heroAccent: string;
  heroText: string;
  heroMuted: string;
  heroGradient: readonly [string, string, string];
  text: string;
  muted: string;
  border: string;
  good: string;
  goodBg: string;
  ok: string;
  okBg: string;
  bad: string;
  badBg: string;
  neutral: string;
  neutralBg: string;
  heroAlertBg: string;
  heroDivider: string;
  holidayGovt: string;
  holidayOffice: string;
  timelineYama: string;
  timelineKuligai: string;
  rose: string;
  saffron: string;
  indigo: string;
  overlay: string;
  webCanvas: string;
};

/** Default Brighter Kumkum–Gold light palette (preserved verbatim from v1.14.6). */
export const lightPalette: ThemePalette = {
  bg: '#FFFDF9',
  surface: '#FAF2E6',
  card: '#FFFFFF',
  primary: '#CC4B0F',
  onPrimary: '#FFFFFF',
  primaryDark: '#8F1E1A',
  primaryBg: '#FFF0E6',
  heroBg: '#9E231E',
  heroSurface: '#821A16',
  heroAccent: '#FFD479',
  heroText: '#FFFDF7',
  heroMuted: '#F5DCD0',
  heroGradient: ['#C23B22', '#9E231E', '#7C1919'],
  text: '#2B1B10',
  muted: '#786657',
  border: '#F0E4D2',
  good: '#2E7D32',
  goodBg: '#EAF5EB',
  ok: '#8A5A00',
  okBg: '#FDF5E2',
  bad: '#C62828',
  badBg: '#FDECEC',
  neutral: '#8D7B68',
  neutralBg: '#F6F1EA',
  heroAlertBg: '#741613',
  heroDivider: '#B83A32',
  holidayGovt: '#1E3A8A',
  holidayOffice: '#115E59',
  timelineYama: '#E07A5F',
  timelineKuligai: '#D96B52',
  rose: '#AD1457',
  saffron: '#8D4B0A',
  indigo: '#6D28D9',
  overlay: 'rgba(20, 10, 5, 0.48)',
  webCanvas: '#F7F1E7',
};

/** Warm obsidian-maroon dark palette with WCAG AA contrast for Tamil text. */
export const darkPalette: ThemePalette = {
  bg: '#150E0C',
  surface: '#241815',
  card: '#1D1310',
  primary: '#F97316',
  onPrimary: '#150E0C',
  primaryDark: '#FFD479',
  primaryBg: '#36211A',
  heroBg: '#6E1714',
  heroSurface: '#52110E',
  heroAccent: '#FFD479',
  heroText: '#FFFDF7',
  heroMuted: '#F3D4C5',
  heroGradient: ['#8B221B', '#6E1714', '#4A0F0C'],
  text: '#FAF2EB',
  muted: '#C0ADA0',
  border: '#382620',
  good: '#4ADE80',
  goodBg: '#163322',
  ok: '#FBBF24',
  okBg: '#3A2B12',
  bad: '#F87171',
  badBg: '#3D1919',
  neutral: '#B5A396',
  neutralBg: '#2A1E1A',
  heroAlertBg: '#460E0C',
  heroDivider: '#8C2D27',
  holidayGovt: '#60A5FA',
  holidayOffice: '#2DD4BF',
  timelineYama: '#F28B6B',
  timelineKuligai: '#E9775A',
  rose: '#F472B6',
  saffron: '#FB923C',
  indigo: '#C084FC',
  overlay: 'rgba(5, 3, 2, 0.72)',
  webCanvas: '#0D0807',
};

/** Static default light colors export for backwards compatibility & non-hook modules. */
export const colors: ThemePalette = lightPalette;

export const fonts = {
  regular: 'NotoSansTamil_400Regular',
  bold: 'NotoSansTamil_700Bold',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24 };

export function shadowsFor(isDark: boolean) {
  return {
    card: Platform.select<ViewStyle>({
      ios: {
        shadowColor: isDark ? '#000000' : '#4A2511',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.28 : 0.06,
        shadowRadius: 8,
      },
      android: { elevation: isDark ? 3 : 2 },
      web: { boxShadow: isDark ? '0 2px 12px rgba(0, 0, 0, 0.35)' : '0 2px 10px rgba(92, 34, 20, 0.06)' },
      default: {},
    }),
    hero: Platform.select<ViewStyle>({
      ios: {
        shadowColor: isDark ? '#000000' : '#4A1212',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: isDark ? 0.4 : 0.2,
        shadowRadius: 12,
      },
      android: { elevation: 5 },
      web: { boxShadow: isDark ? '0 8px 24px rgba(0, 0, 0, 0.45)' : '0 8px 24px rgba(85, 20, 20, 0.22)' },
      default: {},
    }),
  };
}

export const shadows = shadowsFor(false);
