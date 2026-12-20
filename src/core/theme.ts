import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  bg: '#FFFDF9',
  surface: '#FAF2E6',
  card: '#FFFFFF',
  primary: '#CC4B0F',
  primaryDark: '#8F1E1A',
  primaryBg: '#FFF0E6',
  heroBg: '#9E231E',
  heroSurface: '#821A16',
  heroAccent: '#FFD479',
  heroText: '#FFFDF7',
  heroMuted: '#F5DCD0',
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
};

export const fonts = {
  regular: 'NotoSansTamil_400Regular',
  bold: 'NotoSansTamil_700Bold',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24 };

export const shadows = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#4A2511',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: { elevation: 2 },
    web: { boxShadow: '0 2px 10px rgba(92, 34, 20, 0.06)' },
    default: {},
  }),
  hero: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#4A1212',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
    },
    android: { elevation: 5 },
    web: { boxShadow: '0 8px 24px rgba(85, 20, 20, 0.22)' },
    default: {},
  }),
};
