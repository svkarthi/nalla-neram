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
};

/** Everything shown on the home screen, in display order. */
export const FEATURES: FeatureTile[] = [
  {
    id: 'nalla-neram',
    icon: 'clock-check-outline',
    tint: colors.primary,
    tintBg: colors.primaryBg,
    title: { ta: 'நல்ல நேரம்', en: 'Nalla Neram' },
    description: { ta: 'தினசரி நல்ல நேரம், ராகு காலம், எமகண்டம், பஞ்சாங்கம்', en: 'Daily good times, Rahu Kalam, Yamagandam, panchangam' },
    route: 'NallaNeram',
  },
  {
    id: 'nalla-naal',
    icon: 'calendar-star',
    tint: colors.good,
    tintBg: colors.goodBg,
    title: { ta: 'நல்ல நாள்', en: 'Nalla Naal' },
    description: { ta: 'திருமணம், கிரகப்பிரவேசம் போன்றவற்றுக்கான நல்ல நாட்கள்', en: 'Auspicious days for marriage, house-warming and more' },
    route: 'NallaNaal',
  },
  {
    id: 'viratha-naatkal',
    icon: 'candle',
    tint: '#9C4221',
    tintBg: '#FEF3E2',
    title: { ta: 'விரத நாட்கள்', en: 'Viratha Naatkal' },
    description: {
      ta: 'பௌர்ணமி, அமாவாசை, பிரதோஷம், ஏகாதசி, சஷ்டி, சதுர்த்தி & நினைவூட்டல்',
      en: 'Pournami, Amavasai, Pradosham, Ekadashi, Sashti, Chathurthi & reminders',
    },
    route: 'NallaNaal',
    params: { initialFilter: 'viratham' },
  },
  {
    id: 'rasi-palan',
    icon: 'zodiac-leo',
    tint: '#6D28D9',
    tintBg: '#F3E8FF',
    title: { ta: 'இராசி பலன்', en: 'Rasi Palan' },
    description: {
      ta: '12 ராசிகளுக்கான இன்றைய சந்திர சஞ்சாரப் பலன்கள், அதிர்ஷ்ட நிறம் & எண்',
      en: 'Daily Moon-transit horoscope for all 12 Rashis, lucky colour & number',
    },
    route: 'RasiPalan',
  },
  {
    id: 'vastu',
    icon: 'compass-rose',
    tint: colors.ok,
    tintBg: colors.okBg,
    title: { ta: 'வாஸ்து', en: 'Vastu' },
    description: {
      ta: 'திசைகாட்டி, அறை வழிகாட்டி, வீட்டு வரைபடம் மற்றும் மதிப்பெண்',
      en: 'Compass, room guide, floor-plan overlay and score',
    },
    route: 'Vastu',
  },
  {
    id: 'porutham',
    icon: 'heart-multiple-outline',
    tint: '#AD1457',
    tintBg: '#FCE4EC',
    title: { ta: 'திருமணப் பொருத்தம்', en: '10 Porutham' },
    description: { ta: 'பெண், மாப்பிள்ளை நட்சத்திரம் கொண்டு 10 பொருத்தம் பார்க்க', en: '10-point Tamil marriage compatibility by star & rashi' },
    route: 'Porutham',
  },
  {
    id: 'birth-star',
    icon: 'star-four-points-outline',
    tint: colors.primaryDark,
    tintBg: colors.surface,
    title: { ta: 'ஜன்ம நட்சத்திரம்', en: 'Birth Star' },
    description: { ta: 'பிறந்த தேதி, நேரத்திலிருந்து நட்சத்திரம், ராசி, லக்னம் அறிக', en: 'Find Janma Nakshatra, Pada, Rashi & Lagna from birth time' },
    route: 'BirthStar',
  },
  {
    id: 'padhigam',
    icon: 'book-open-page-variant-outline',
    tint: '#8D4B0A',
    tintBg: colors.primaryBg,
    title: { ta: 'பதிகங்கள்', en: 'Padhigams' },
    description: {
      ta: 'தேவாரம், திருவாசகம், விநாயகர், முருகன், அபிராமி அந்தாதி & பெருமாள் பதிகங்கள்',
      en: 'Thevaram, Thiruvasagam, Vinayagar, Murugan, Abirami Andhadhi & Perumal hymns',
    },
    route: 'Padhigam',
  },
];
