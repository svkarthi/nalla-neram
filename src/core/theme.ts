import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  bg: '#FCF8F2',
  surface: '#F7EFE2',
  card: '#FFFFFF',
  primary: '#B4410B',
  primaryDark: '#7A1F1F',
  primaryBg: '#FCEEE6',
  heroBg: '#7A1F1F',
  heroSurface: '#631717',
  heroAccent: '#F5C469',
  heroText: '#FFF8EC',
  heroMuted: '#EDD4C6',
  text: '#2B1B10',
  muted: '#7B6A5A',
  border: '#EDE2D0',
  good: '#2E7D32',
  goodBg: '#EAF5EB',
  ok: '#B7791F',
  okBg: '#FDF5E2',
  bad: '#C62828',
  badBg: '#FDECEC',
  neutral: '#8D7B68',
  neutralBg: '#F4EFE8',
  heroAlertBg: '#5C1111',
  heroDivider: '#913838',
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
