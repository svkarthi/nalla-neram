import type { IconName } from '@core/components/ui';
import type { Bilingual } from '@core/i18n';
import type { RootStackParamList } from '@core/navigation/types';
import { colors } from '@core/theme';

export type FeatureTile = {
  id: string;
  icon: IconName;
  /** Optional custom SVG emblem for Home tiles (falls back to `icon`). */
  customIcon?: 'lamp' | 'rasiChakra' | 'muhurtham' | 'vastu';
  tint: string;
  tintBg: string;
  title: Bilingual;
  /** Root route to open. */
  route: Exclude<keyof RootStackParamList, 'Home' | 'Settings'>;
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
    route: 'NallaNeram',
    group: 'daily',
  },
  {
    id: 'nalla-naal',
    icon: 'calendar-star',
    tint: colors.good,
    tintBg: colors.goodBg,
    title: { ta: 'நல்ல நாள்', en: 'Nalla Naal' },
    route: 'NallaNaal',
    group: 'daily',
  },
  {
    id: 'viratha-naatkal',
    icon: 'fire',
    customIcon: 'lamp',
    tint: '#9C4221',
    tintBg: '#FEF3E2',
    title: { ta: 'விரத நாட்கள்', en: 'Viratha Naatkal' },
    route: 'NallaNaal',
    params: { initialFilter: 'viratham' },
    group: 'daily',
  },
  {
    id: 'rasi-palan',
    icon: 'star-circle-outline',
    customIcon: 'rasiChakra',
    tint: colors.indigo,
    tintBg: '#F3E8FF',
    title: { ta: 'இராசி பலன்', en: 'Rasi Palan' },
    route: 'RasiPalan',
    group: 'daily',
  },
  {
    id: 'vastu',
    icon: 'compass-rose',
    customIcon: 'vastu',
    tint: colors.ok,
    tintBg: colors.okBg,
    title: { ta: 'வாஸ்து', en: 'Vastu' },
    route: 'Vastu',
    group: 'tools',
  },
  {
    id: 'porutham',
    icon: 'heart-multiple-outline',
    customIcon: 'muhurtham',
    tint: colors.rose,
    tintBg: '#FCE4EC',
    title: { ta: 'திருமணப் பொருத்தம்', en: '10 Porutham' },
    route: 'Porutham',
    group: 'tools',
  },
  {
    id: 'birth-star',
    icon: 'star-four-points-outline',
    tint: colors.primaryDark,
    tintBg: colors.surface,
    title: { ta: 'ஜன்ம நட்சத்திரம்', en: 'Birth Star' },
    route: 'BirthStar',
    group: 'tools',
  },
  {
    id: 'tamil-date-finder',
    icon: 'calendar-sync-outline',
    tint: colors.primary,
    tintBg: colors.primaryBg,
    title: { ta: 'நட்சத்திர / திதி நாள்', en: 'Star & Thithi' },
    route: 'TamilDateFinder',
    group: 'tools',
  },
  {
    id: 'numerology',
    icon: 'numeric-9-box-multiple-outline',
    tint: colors.indigo,
    tintBg: '#F3E8FF',
    title: { ta: 'எண் கணிதம்', en: 'Numerology' },
    route: 'Numerology',
    group: 'tools',
  },
  {
    id: 'padhigam',
    icon: 'book-open-page-variant-outline',
    tint: colors.saffron,
    tintBg: colors.primaryBg,
    title: { ta: 'பதிகங்கள்', en: 'Padhigams' },
    route: 'Padhigam',
    group: 'daily',
  },
];
