import type { IconName } from '../components/ui';
import type { Bilingual } from '../i18n';
import type { RootStackParamList } from './types';

export type Destination = {
  id: string;
  title: Bilingual;
  subtitle: Bilingual;
  icon: IconName;
  customIcon?: 'lamp' | 'rasiChakra' | 'muhurtham' | 'vastu';
  group: 'daily' | 'tools' | 'vastu' | 'marriage' | 'guide';
  /** Search keywords (Tamil + Romanized aliases) for offline Global Search (N4). */
  aliases: string[];
  open: (navigation: { navigate: (...args: never[]) => void }) => void;
};

/**
 * Single source of truth for all navigable destinations (N2 Favourites, N4 Search, All Tools).
 * Preserves existing route names and params while enabling direct jumps to Manaiyadi and Muhurtham.
 */
export const DESTINATIONS: Destination[] = [
  {
    id: 'nalla-neram',
    title: { ta: 'நல்ல நேரம்', en: 'Nalla Neram' },
    subtitle: { ta: 'தினசரி சுப நேரம், ராகு காலம், ஹோரை', en: 'Daily auspicious times, Rahu & Horas' },
    icon: 'clock-check-outline',
    group: 'daily',
    aliases: ['nalla neram', 'panchangam', 'rahu', 'yama', 'gowri', 'hora', 'நல்ல நேரம்', 'பஞ்சாங்கம்', 'ராகு', 'கௌரி', 'ஹோரை'],
    open: (nav) => (nav.navigate as (r: keyof RootStackParamList) => void)('NallaNeram'),
  },
  {
    id: 'nalla-naal',
    title: { ta: 'நல்ல நாள்', en: 'Nalla Naal' },
    subtitle: { ta: 'மாதாந்திர சுப நாட்கள் & விடுமுறை', en: 'Monthly good days & holidays' },
    icon: 'calendar-star',
    group: 'daily',
    aliases: ['nalla naal', 'good day', 'calendar', 'holiday', 'நல்ல நாள்', 'சுப நாள்', 'விடுமுறை'],
    open: (nav) => (nav.navigate as (r: 'NallaNaal', p?: RootStackParamList['NallaNaal']) => void)('NallaNaal', { initialFilter: 'all' }),
  },
  {
    id: 'viratha-naatkal',
    title: { ta: 'விரத நாட்கள்', en: 'Viratha Naatkal' },
    subtitle: { ta: 'ஏகாதசி, பிரதோஷம், அமாவாசை, பௌர்ணமி', en: 'Ekadashi, Pradosham, Amavasai, Pournami' },
    icon: 'fire',
    customIcon: 'lamp',
    group: 'daily',
    aliases: ['viratham', 'fasting', 'ekadashi', 'pradosham', 'amavasai', 'pournami', 'shashti', 'விரதம்', 'ஏகாதசி', 'பிரதோஷம்', 'அமாவாசை', 'பௌர்ணமி'],
    open: (nav) => (nav.navigate as (r: 'NallaNaal', p?: RootStackParamList['NallaNaal']) => void)('NallaNaal', { initialFilter: 'viratham' }),
  },
  {
    id: 'holidays',
    title: { ta: 'அரசு & வங்கி விடுமுறைகள்', en: 'Govt & Bank Holidays' },
    subtitle: { ta: 'தமிழ்நாடு பொது விடுமுறைகள்', en: 'Tamil Nadu public holidays' },
    icon: 'bank-outline',
    group: 'daily',
    aliases: ['holidays', 'govt', 'bank', 'leave', 'விடுமுறை', 'அரசு', 'வங்கி'],
    open: (nav) => (nav.navigate as (r: 'NallaNaal', p?: RootStackParamList['NallaNaal']) => void)('NallaNaal', { initialFilter: 'holidays' }),
  },
  {
    id: 'rasi-palan',
    title: { ta: 'இராசி பலன்', en: 'Rasi Palan' },
    subtitle: { ta: 'சந்திர கோச்சாரம் & சந்திராஷ்டமம்', en: 'Moon transit & Chandrashtama' },
    icon: 'star-circle-outline',
    customIcon: 'rasiChakra',
    group: 'daily',
    aliases: ['rasi palan', 'rashi', 'horoscope', 'chandrashtama', 'ராசி பலன்', 'இராசி பலன்', 'சந்திராஷ்டமம்'],
    open: (nav) => (nav.navigate as (r: keyof RootStackParamList) => void)('RasiPalan'),
  },
  {
    id: 'padhigam',
    title: { ta: 'பதிகங்கள்', en: 'Padhigams' },
    subtitle: { ta: 'திருமுறை, பிரபந்தம், திருப்புகழ்', en: 'Tamil devotional hymns' },
    icon: 'book-open-page-variant-outline',
    group: 'daily',
    aliases: ['padhigam', 'thevaram', 'thiruvasagam', 'thiruppugazh', 'prabandham', 'பதிகம்', 'பதிகங்கள்', 'தேவாரம்', 'திருவாசகம்'],
    open: (nav) => (nav.navigate as (r: 'Padhigam') => void)('Padhigam'),
  },
  {
    id: 'vastu',
    title: { ta: 'வாஸ்து', en: 'Vastu' },
    subtitle: { ta: 'திசைகாட்டி, வரைபடம் & அறிக்கை', en: 'Compass, floor plan & report' },
    icon: 'compass-rose',
    customIcon: 'vastu',
    group: 'vastu',
    aliases: ['vastu', 'vaastu', 'compass', 'plan', 'report', 'வாஸ்து', 'திசைகாட்டி', 'வரைபடம்'],
    open: (nav) => (nav.navigate as (r: 'Vastu') => void)('Vastu'),
  },
  {
    id: 'manaiyadi',
    title: { ta: 'மனையடி சாஸ்திரம்', en: 'Manaiyadi Sasthiram' },
    subtitle: { ta: '6–100 அடி அளவுகள், சுவர் உயரம் & யோகங்கள்', en: '6–100 ft measurements, wall height & Yogas' },
    icon: 'ruler-square',
    group: 'vastu',
    aliases: ['manaiyadi', 'manayadi', 'feet', 'measurement', 'yoga', 'மனையடி', 'மனையடி சாஸ்திரம்', 'அளவு'],
    open: (nav) => (nav.navigate as (r: 'Vastu', p?: { screen?: string }) => void)('Vastu', { screen: 'Manaiyadi' }),
  },
  {
    id: 'entrance-finder',
    title: { ta: 'உச்ச வாசல் (32 பாதம்)', en: 'Entrance / Ucha Vasal' },
    subtitle: { ta: 'தலைவாசல் திசை & பாத மதிப்பீடு', en: 'Main door facing & 32-Pada check' },
    icon: 'door-open',
    group: 'vastu',
    aliases: ['entrance', 'ucha vasal', 'door', 'vasal', 'உச்ச வாசல்', 'தலைவாசல்', 'வாசல்'],
    open: (nav) => (nav.navigate as (r: 'Vastu', p?: { screen?: string }) => void)('Vastu', { screen: 'EntranceFinder' }),
  },
  {
    id: 'plot-guide',
    title: { ta: 'மனை வடிவம் & தெருக்குத்து', en: 'Plot Shape & Veedhi Shoola' },
    subtitle: { ta: 'நில வடிவம் & சாலை சந்திப்பு வழிகாட்டி', en: 'Plot geometry & road-thrust guide' },
    icon: 'vector-polygon',
    group: 'vastu',
    aliases: ['plot', 'veedhi shoola', 'therukuthu', 'road', 'மனை வடிவம்', 'தெருக்குத்து', 'வீதி சூலம்'],
    open: (nav) => (nav.navigate as (r: 'Vastu', p?: { screen?: string }) => void)('Vastu', { screen: 'PlotGuide' }),
  },
  {
    id: 'home-checklist',
    title: { ta: 'வீடு வாங்கும் சரிபார்ப்பு', en: 'Ready-Home Checklist' },
    subtitle: { ta: 'திசை அடிப்படையிலான 6-புள்ளி ஆய்வு', en: 'Facing-based quick home check' },
    icon: 'clipboard-check-outline',
    group: 'vastu',
    aliases: ['checklist', 'ready home', 'buy house', 'rent', 'சரிபார்ப்பு', 'வீடு வாங்கும்'],
    open: (nav) => (nav.navigate as (r: 'Vastu', p?: { screen?: string }) => void)('Vastu', { screen: 'HomeChecklist' }),
  },
  {
    id: 'porutham',
    title: { ta: 'திருமணப் பொருத்தம்', en: '10 Porutham' },
    subtitle: { ta: 'தசப் பொருத்தம் & சேமித்த ஒப்பீடுகள்', en: 'Tamil 10 Porutham & saved matches' },
    icon: 'heart-multiple-outline',
    customIcon: 'muhurtham',
    group: 'marriage',
    aliases: ['porutham', 'marriage', 'matching', 'thirumanam', 'rajju', 'பொருத்தம்', 'திருமணம்', 'ரஜ்ஜு'],
    open: (nav) => (nav.navigate as (r: 'Porutham') => void)('Porutham'),
  },
  {
    id: 'muhurtham',
    title: { ta: 'திருமண முகூர்த்தம்', en: 'Wedding Muhurtham' },
    subtitle: { ta: 'சுப முகூர்த்த தேதிகள் & லக்னம்', en: 'Auspicious wedding dates & lagna' },
    icon: 'ring',
    group: 'marriage',
    aliases: ['muhurtham', 'muhurat', 'wedding', 'lagna', 'முகூர்த்தம்', 'திருமண முகூர்த்தம்', 'லக்னம்'],
    open: (nav) => (nav.navigate as (r: 'NallaNaal', p?: RootStackParamList['NallaNaal']) => void)('NallaNaal', { initialFilter: 'muhurtham' }),
  },
  {
    id: 'birth-star',
    title: { ta: 'ஜன்ம நட்சத்திரம்', en: 'Birth Star Finder' },
    subtitle: { ta: 'நட்சத்திரம், பாதம், ராசி கண்டறிதல்', en: 'Find Nakshatra, Pada & Rashi' },
    icon: 'star-four-points-outline',
    group: 'tools',
    aliases: ['birth star', 'nakshatra', 'janma', 'pada', 'ஜன்ம நட்சத்திரம்', 'நட்சத்திரம்', 'பாதம்'],
    open: (nav) => (nav.navigate as (r: 'BirthStar') => void)('BirthStar'),
  },
  {
    id: 'tamil-date-finder',
    title: { ta: 'நட்சத்திர / திதி நாள்', en: 'Star & Thithi Finder' },
    subtitle: { ta: 'ஆண்டு நட்சத்திரப் பிறந்தநாள் / திதி தேதி', en: 'Annual star birthday & Thithi date' },
    icon: 'calendar-sync-outline',
    group: 'tools',
    aliases: ['anniversary', 'thithi', 'star birthday', 'நட்சத்திர நாள்', 'திதி நாள்', 'சிராத்தம்'],
    open: (nav) => (nav.navigate as (r: 'TamilDateFinder') => void)('TamilDateFinder'),
  },
  {
    id: 'numerology',
    title: { ta: 'எண் கணிதம்', en: 'Numerology' },
    subtitle: { ta: 'பெயர் எண், வாகன எண், தொலைபேசி / வீட்டு எண்', en: 'Name, vehicle & phone / door number' },
    icon: 'numeric-9-box-multiple-outline',
    group: 'tools',
    aliases: ['numerology', 'name number', 'vehicle number', 'car number', 'bike number', 'phone number', 'lucky number', 'chaldean', 'pythagorean', 'எண் கணிதம்', 'பெயர் எண்', 'வாகன எண்', 'அதிர்ஷ்ட எண்'],
    open: (nav) => (nav.navigate as (r: 'Numerology') => void)('Numerology'),
  },
  {
    id: 'glossary',
    title: { ta: 'எளிய விளக்கம்', en: 'Know the terms' },
    subtitle: { ta: 'பொருள், பயன்பாடு, எடுத்துக்காட்டு', en: 'Simple meanings and everyday examples' },
    icon: 'book-alphabet',
    group: 'guide',
    aliases: ['terms', 'glossary', 'meaning', 'help', 'அகராதி', 'விளக்கம்'],
    open: (nav) => (nav.navigate as (r: 'Glossary') => void)('Glossary'),
  },
  {
    id: 'rulebook',
    title: { ta: 'கணக்கீட்டு விதிகள் & ஆதாரங்கள்', en: 'Calculation Guide & Sources' },
    subtitle: { ta: 'திருக்கணிதம், முகூர்த்தம், வாஸ்து விதிகள்', en: 'How every timing & score is computed' },
    icon: 'book-open-variant',
    group: 'guide',
    aliases: ['rulebook', 'guide', 'how calculated', 'source', 'thirukanitha', 'கணக்கீடு', 'விதிகள்', 'ஆதாரங்கள்'],
    open: (nav) => (nav.navigate as (r: 'Rulebook') => void)('Rulebook'),
  },
];

export const DESTINATION_BY_ID: Record<string, Destination> = Object.fromEntries(
  DESTINATIONS.map((d) => [d.id, d]),
);
