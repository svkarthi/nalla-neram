import type { IconName } from '@core/components/ui';
import type { Bilingual } from '@core/i18n';
import type { RootStackParamList } from '@core/navigation/types';
import { colors } from '@core/theme';

export type FeatureTile = {
  id: string;
  icon: IconName;
  tint: string;
  tintBg: string;
  title: Bilingual;
  description: Bilingual;
  /** Root route to open, or `null` while the feature is not built yet. */
  route: Exclude<keyof RootStackParamList, 'Home' | 'Settings'> | null;
  /** Optional route params when opening `route` (e.g. pre-filtering NallaNaal to Viratham). */
  params?: RootStackParamList['NallaNaal'];
  /** Daily essentials are shown first; occasional tools live in a secondary group. */
  group: 'daily' | 'tools';
};

/** Everything shown on the home screen, in display order. */
export const FEATURES: FeatureTile[] = [
  {
    id: 'nalla-neram',
    icon: 'clock-check-outline',
    tint: colors.primary,
    tintBg: colors.primaryBg,
    title: { ta: 'நல்ல நேரம்', en: 'Nalla Neram' },
    description: { ta: 'ராகு காலம் & பஞ்சாங்கம்', en: 'Rahu Kalam & Panchangam' },
    route: 'NallaNeram',
    group: 'daily',
  },
  {
    id: 'nalla-naal',
    icon: 'calendar-star',
    tint: colors.good,
    tintBg: colors.goodBg,
    title: { ta: 'நல்ல நாள்', en: 'Nalla Naal' },
    description: { ta: 'முகூர்த்தம் & சுப நாட்கள்', en: 'Muhurtham & auspicious days' },
    route: 'NallaNaal',
    group: 'daily',
  },
  {
    id: 'viratha-naatkal',
    icon: 'candle',
    tint: '#9C4221',
    tintBg: '#FEF3E2',
    title: { ta: 'விரத நாட்கள்', en: 'Viratha Naatkal' },
    description: { ta: 'பௌர்ணமி, பிரதோஷம் & அலர்ட்', en: 'Pournami, Pradosham & alerts' },
    route: 'NallaNaal',
    params: { initialFilter: 'viratham' },
    group: 'daily',
  },
  {
    id: 'rasi-palan',
    icon: 'zodiac-leo',
    tint: '#6D28D9',
    tintBg: '#F3E8FF',
    title: { ta: 'இராசி பலன்', en: 'Rasi Palan' },
    description: { ta: 'இன்றைய 12 ராசி பலன்கள்', en: 'Daily 12-Rashi horoscope' },
    route: 'RasiPalan',
    group: 'daily',
  },
  {
    id: 'vastu',
    icon: 'compass-rose',
    tint: colors.ok,
    tintBg: colors.okBg,
    title: { ta: 'வாஸ்து', en: 'Vastu' },
    description: { ta: 'திசைகாட்டி & வீட்டு வரைபடம்', en: 'Compass & floor-plan score' },
    route: 'Vastu',
    group: 'tools',
  },
  {
    id: 'porutham',
    icon: 'heart-multiple-outline',
    tint: '#AD1457',
    tintBg: '#FCE4EC',
    title: { ta: 'திருமணப் பொருத்தம்', en: '10 Porutham' },
    description: { ta: '10 நட்சத்திரப் பொருத்தம்', en: '10-point marriage match' },
    route: 'Porutham',
    group: 'tools',
  },
  {
    id: 'birth-star',
    icon: 'star-four-points-outline',
    tint: colors.primaryDark,
    tintBg: colors.surface,
    title: { ta: 'ஜன்ம நட்சத்திரம்', en: 'Birth Star' },
    description: { ta: 'நட்சத்திரம், ராசி & லக்னம்', en: 'Star, Rashi & Lagna' },
    route: 'BirthStar',
    group: 'tools',
  },
  {
    id: 'padhigam',
    icon: 'book-open-page-variant-outline',
    tint: '#8D4B0A',
    tintBg: colors.primaryBg,
    title: { ta: 'பதிகங்கள்', en: 'Padhigams' },
    description: { ta: 'தமிழ் வேதத் திரட்டு', en: 'Tamil devotional hymns' },
    route: 'Padhigam',
    group: 'daily',
  },
];
