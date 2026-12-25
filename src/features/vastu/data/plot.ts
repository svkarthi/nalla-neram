import type { Bilingual } from '@core/i18n';

export type PlotVerdict = 'ideal' | 'caution' | 'avoid';

export type PlotShapeId =
  | 'square'
  | 'rectangle'
  | 'neExtended'
  | 'nwExtended'
  | 'seExtended'
  | 'swExtended'
  | 'neCut'
  | 'swCut'
  | 'irregular';

export type PlotShape = {
  id: PlotShapeId;
  name: Bilingual;
  verdict: PlotVerdict;
  /** SVG polygon points in a 100x100 viewBox (top = North, right = East). */
  points: string;
  /** Optional dashed inner rectangle showing the ideal squared portion to build on. */
  buildRect?: { x: number; y: number; width: number; height: number };
  about: Bilingual;
  tip: Bilingual;
};

export type VeedhiId = 'NNE' | 'ENE' | 'ESE' | 'SSE' | 'SSW' | 'WSW' | 'WNW' | 'NNW';

export type VeedhiShoola = {
  id: VeedhiId;
  name: Bilingual;
  verdict: 'good' | 'avoid';
  /** Line coordinates inside a 240x240 viewBox (plot sits at x:72..168, y:72..168). */
  road: { x1: number; y1: number; x2: number; y2: number };
  labelPos: { x: number; y: number };
  about: Bilingual;
  tip: Bilingual;
};

const pair = (ta: string, en: string): Bilingual => ({ ta, en });

export const PLOT_SHAPES: PlotShape[] = [
  {
    id: 'square',
    name: pair('சதுர மனை', 'Square plot'),
    verdict: 'ideal',
    points: '20,20 80,20 80,80 20,80',
    about: pair(
      'நான்கு பக்கங்களும் சமமான சதுர மனை மிகச் சமநிலையான, சிறந்த வடிவமாகக் கருதப்படுகிறது.',
      'A square plot with equal sides is traditionally regarded as the most balanced and auspicious shape.',
    ),
    tip: pair(
      'வடகிழக்கில் அதிக திறந்தவெளி விட்டுக் கட்டிடத்தை அமைத்தால் சிறப்பு.',
      'Leave slightly more open setback on the north and east sides when placing the building.',
    ),
  },
  {
    id: 'rectangle',
    name: pair('செவ்வக மனை', 'Rectangle plot'),
    verdict: 'ideal',
    points: '14,28 86,28 86,72 14,72',
    about: pair(
      'நீளம் அகல விகிதம் 1:1.5 முதல் 1:2 வரை உள்ள செவ்வக மனை குடும்பம் மற்றும் தொழில் வளர்ச்சிக்கு ஏற்றது.',
      'A regular rectangle (up to roughly 1:2 proportion) is ideal for homes and steady growth.',
    ),
    tip: pair(
      'நீளப் பக்கம் வடக்கு–தெற்கு அல்லது கிழக்கு–மேற்காக நேராக அமைந்திருப்பது நலம்.',
      'Best when aligned closely with the cardinal directions (north–south or east–west).',
    ),
  },
  {
    id: 'neExtended',
    name: pair('வடகிழக்கு வளர்ந்த மனை', 'NE-extended plot'),
    verdict: 'ideal',
    points: '20,22 90,10 80,80 20,80',
    buildRect: { x: 24, y: 26, width: 52, height: 50 },
    about: pair(
      'ஈசான்ய மூலை (வடகிழக்கு) மட்டும் வளர்ந்திருப்பது செல்வம், நல்வாழ்வு மற்றும் கல்விக்கு மிக உகந்ததாகக் கருதப்படுகிறது.',
      'An extension only toward the northeast (Ishanya) is the one corner projection considered auspicious.',
    ),
    tip: pair(
      'வளர்ந்த வடகிழக்குப் பகுதியைத் திறந்த தோட்டமாக அல்லது நீர் ஆதாரமாகப் பயன்படுத்தி, வீட்டைச் சதுர/செவ்வகமாகக் கட்டவும்.',
      'Keep the extended NE portion light and open (garden or water sump) while building the house as a regular rectangle.',
    ),
  },
  {
    id: 'nwExtended',
    name: pair('வடமேற்கு வளர்ந்த மனை', 'NW-extended plot'),
    verdict: 'caution',
    points: '10,10 80,22 80,80 20,80',
    buildRect: { x: 24, y: 26, width: 52, height: 50 },
    about: pair(
      'வடமேற்கு வளர்ந்திருந்தால் அலைச்சல், மாற்றங்கள் கூடும் என மரபுப்படி கூறப்படுகிறது.',
      'An extension toward the northwest is often linked with frequent travel, restlessness, or shifting plans.',
    ),
    tip: pair(
      'வளர்ந்த பகுதியைச் சுற்றுச்சுவரால் பிரித்து, முக்கிய வீட்டைச் சதுர/செவ்வக வடிவமாக அமைக்கலாம்.',
      'Square off the built footprint and separate the extra NW strip with a neat partition wall or parking zone.',
    ),
  },
  {
    id: 'seExtended',
    name: pair('தென்கிழக்கு வளர்ந்த மனை', 'SE-extended plot'),
    verdict: 'caution',
    points: '20,20 80,20 90,90 20,80',
    buildRect: { x: 24, y: 24, width: 52, height: 52 },
    about: pair(
      'தென்கிழக்கு மட்டும் நீண்டிருப்பது கூடுதல் வெப்பம், செலவு மற்றும் பரபரப்பைத் தரும் எனக் கருதப்படுகிறது.',
      'A projection toward the southeast is traditionally treated with caution for excess energy or expenses.',
    ),
    tip: pair(
      'வளர்ந்த பகுதியை நேராகச் சுற்றுச்சுவர் மூலம் பிரித்து, வீட்டை வழக்கமான செவ்வகமாகக் கட்டவும்.',
      'Separate the extra SE projection cleanly with an inner compound wall and build a regular rectangular house.',
    ),
  },
  {
    id: 'swExtended',
    name: pair('தென்மேற்கு வளர்ந்த மனை', 'SW-extended plot'),
    verdict: 'avoid',
    points: '20,20 80,20 80,80 10,90',
    buildRect: { x: 24, y: 24, width: 52, height: 52 },
    about: pair(
      'தென்மேற்கு (நைருதி) மூலை மட்டும் வளர்ந்திருப்பது வாஸ்து மரபில் தவிர்க்கப்பட வேண்டிய முக்கியக் குறைபாடு.',
      'A projection toward the southwest (Nairuthi) is traditionally avoided for residential plots.',
    ),
    tip: pair(
      'கட்டுமானத்தைச் சதுர/செவ்வகமாகச் சுருக்கி, தென்மேற்கில் உள்சுவர் பிரிப்பு அமைத்துத் தகுந்த ஆலோசனை பெறவும்.',
      'Square off the usable area with a compound wall and consult a Vastu practitioner before purchasing or building.',
    ),
  },
  {
    id: 'neCut',
    name: pair('வடகிழக்கு குறைந்த மனை', 'NE-cut plot'),
    verdict: 'avoid',
    points: '20,20 56,20 80,44 80,80 20,80',
    about: pair(
      'ஈசான்ய மூலை வெட்டப்பட்டிருப்பதால் ஒளி, வளர்ச்சி மற்றும் ஆக்கப்பூர்வ ஆற்றல் குறையும் எனத் தவிர்க்கப்படுகிறது.',
      'A missing or cut northeast corner is traditionally considered unfavourable for growth and clarity.',
    ),
    tip: pair(
      'இயன்றால் அருகிலுள்ள பகுதியைச் சேர்த்துச் சதுரமாக்கவும்; இல்லையேல் உள் அமைப்பைச் சதுரமாகப் பிரித்துக் கட்டவும்.',
      'If possible, square off the plot perimeter or avoid building in the cut corner.',
    ),
  },
  {
    id: 'swCut',
    name: pair('தென்மேற்கு குறைந்த மனை', 'SW-cut plot'),
    verdict: 'avoid',
    points: '20,20 80,20 80,80 44,80 20,56',
    about: pair(
      'தென்மேற்கு மூலை குறைந்திருப்பது வீட்டின் நிலைத்தன்மைக்கும் பாதுகாப்பிற்கும் உகந்ததல்ல எனக் கருதப்படுகிறது.',
      'A missing southwest corner is traditionally avoided as SW anchors stability and rest.',
    ),
    tip: pair(
      'மீதமுள்ள சதுர/செவ்வகப் பகுதியில் மட்டும் கட்டிடம் அமைத்து, தென்மேற்குப் பகுதியைத் தெளிவாக மூடி வைக்கவும்.',
      'Keep the building footprint rectangular and solid on its SW side; review carefully before buying.',
    ),
  },
  {
    id: 'irregular',
    name: pair('முக்கோணம் / ஒழுங்கற்ற வடிவம்', 'Triangle / irregular plot'),
    verdict: 'avoid',
    points: '50,16 88,82 14,82',
    buildRect: { x: 35, y: 48, width: 32, height: 30 },
    about: pair(
      'முக்கோணம், அரைவட்டம் அல்லது பல கோண ஒழுங்கற்ற மனைகளில் இட விரயம் அதிகம்; வாஸ்துப்படி தவிர்க்கப்படுகிறது.',
      'Triangular or sharply irregular plots waste setback space and are traditionally avoided for homes.',
    ),
    tip: pair(
      'ஏற்கெனவே உள்ள மனையாக இருந்தால் நடுவில் சதுர/செவ்வக உள்சுவர் பிரித்து, மீதியைத் தோட்டமாகப் பயன்படுத்தவும்.',
      'For an existing plot, carve out a regular rectangle with a compound wall and keep leftover wedges as greenery.',
    ),
  },
];

/**
 * Eight classical Tamil Veedhi Shoola (street focus / T-junction road hit) directions.
 * Plot sits at x:72..168, y:72..168 inside a 240x240 SVG (top = North, right = East).
 */
export const VEEDHI_SHOOLA: VeedhiShoola[] = [
  {
    id: 'NNE',
    name: pair('வடக்கு ஈசான்யத் தெருக்குத்து', 'North–NE street focus'),
    verdict: 'good',
    road: { x1: 146, y1: 28, x2: 146, y2: 72 },
    labelPos: { x: 146, y: 12 },
    about: pair(
      'வடக்கிலிருந்து நேராக ஈசான்ய (வடகிழக்கு) பக்கத்தை நோக்கி வரும் சாலை சுபத் தெருக்குத்து; வளர்ச்சி மற்றும் வரவுக்கு நன்று.',
      'A road meeting the north wall toward the NE corner (NNE) is considered auspicious, supporting growth and income.',
    ),
    tip: pair(
      'இந்தத் திசையில் சுத்தமான திறந்தவெளி மற்றும் உச்ச வாசல் அமைத்தால் நன்மை கூடும்.',
      'Works well with a clean setback and a well-positioned North entrance (N3–N5).',
    ),
  },
  {
    id: 'ENE',
    name: pair('கிழக்கு ஈசான்யத் தெருக்குத்து', 'East–NE street focus'),
    verdict: 'good',
    road: { x1: 228, y1: 94, x2: 168, y2: 94 },
    labelPos: { x: 220, y: 80 },
    about: pair(
      'கிழக்கிலிருந்து வடகிழக்குப் பகுதிக்கு நேராக வரும் சாலை மிகவும் சுபமானது; முன்னேற்றம் மற்றும் நற்பெயரைத் தரும்.',
      'A road meeting the east wall toward the NE corner (ENE) is considered auspicious for progress and reputation.',
    ),
    tip: pair(
      'அதிகாலை ஒளி மற்றும் காற்றோட்டம் நன்றாகக் கிடைக்கும்படி அமைப்பது சிறப்பு.',
      'Keep the eastern setback open for morning sunlight and ventilation.',
    ),
  },
  {
    id: 'SSE',
    name: pair('தெற்கு அக்னித் தெருக்குத்து', 'South–SE street focus'),
    verdict: 'good',
    road: { x1: 146, y1: 210, x2: 146, y2: 168 },
    labelPos: { x: 146, y: 232 },
    about: pair(
      'தெற்கிலிருந்து தென்கிழக்குப் பக்கமாக வரும் சாலை தமிழ் வாஸ்து மரபில் சுபமானதாகக் கருதப்படுகிறது.',
      'In Tamil Vastu tradition, a road meeting the south wall toward the SE side (SSE) is generally favourable.',
    ),
    tip: pair(
      'தெற்கு பார்த்த வீடுகளுக்கு S3–S4 உச்ச வாசல் மற்றும் உறுதியான சுற்றுச்சுவர் அமைப்பது நலம்.',
      'Pair with a proper SE-side entrance (S3–S4) and a sturdy compound wall.',
    ),
  },
  {
    id: 'WNW',
    name: pair('மேற்கு வாயுத் தெருக்குத்து', 'West–NW street focus'),
    verdict: 'good',
    road: { x1: 12, y1: 94, x2: 72, y2: 94 },
    labelPos: { x: 20, y: 80 },
    about: pair(
      'மேற்கிலிருந்து வடமேற்குப் பகுதியை நோக்கி வரும் சாலை சுபமானது; தொழில் மற்றும் நிலையான வளர்ச்சிக்கு ஏற்றது.',
      'A road meeting the west wall toward the NW side (WNW) is traditionally regarded as favourable for steady progress.',
    ),
    tip: pair(
      'சீரான கட்டிட அமைப்பு மற்றும் W3–W4 உச்ச வாசலுடன் நன்கு பொருந்தும்.',
      'Complements balanced western entrances (W3–W4) and clear setback.',
    ),
  },
  {
    id: 'ESE',
    name: pair('கிழக்கு அக்னித் தெருக்குத்து', 'East–SE street focus'),
    verdict: 'avoid',
    road: { x1: 228, y1: 146, x2: 168, y2: 146 },
    labelPos: { x: 220, y: 166 },
    about: pair(
      'கிழக்கிலிருந்து தென்கிழக்கு (அக்னி) மூலையை நேராகத் தாக்கும் சாலை மரபுப்படி தவிர்க்கப்படுகிறது; பரபரப்பு, செலவு கூடலாம்.',
      'A road hitting directly toward the east–SE side is traditionally avoided for excess heat, tension, or expenses.',
    ),
    tip: pair(
      'தலைவாசலைச் சாலையின் நேர் எதிரில் வைக்காமல், உயரமான சுற்றுச்சுவர் மற்றும் மரங்களால் தடுப்பு அமைக்கலாம்.',
      'Avoid placing the main door directly facing the road; buffer the wall with landscaping or a solid compound wall.',
    ),
  },
  {
    id: 'SSW',
    name: pair('தெற்கு நைருதித் தெருக்குத்து', 'South–SW street focus'),
    verdict: 'avoid',
    road: { x1: 94, y1: 210, x2: 94, y2: 168 },
    labelPos: { x: 94, y: 232 },
    about: pair(
      'தெற்கிலிருந்து தென்மேற்கு (நைருதி) பக்கமாக நேராக வரும் சாலை மிகவும் தவிர்க்க வேண்டிய தெருக்குத்தாகும்.',
      'A road meeting the south wall toward the SW corner (SSW) is strongly avoided in traditional Vastu.',
    ),
    tip: pair(
      'நேரடி வாசலைத் தவிர்த்து, உறுதியான சுற்றுச்சுவர் அமைத்து வாஸ்து நிபுணர் ஆலோசனை பெறுவது நல்லது.',
      'Keep the SW wall completely closed and solid; seek an on-site review before buying such a plot.',
    ),
  },
  {
    id: 'WSW',
    name: pair('மேற்கு நைருதித் தெருக்குத்து', 'West–SW street focus'),
    verdict: 'avoid',
    road: { x1: 12, y1: 146, x2: 72, y2: 146 },
    labelPos: { x: 20, y: 166 },
    about: pair(
      'மேற்கிலிருந்து தென்மேற்குப் பகுதியை நேராகத் தாக்கும் சாலை நிலைத்தன்மைக்கு உகந்ததல்ல எனத் தவிர்க்கப்படுகிறது.',
      'A road hitting the west wall toward the SW corner (WSW) is traditionally avoided for stability concerns.',
    ),
    tip: pair(
      'தென்மேற்குப் பகுதியைத் திறக்காமல் மூடி, பசுமை மற்றும் தடுப்புச் சுவர் அமைக்கலாம்.',
      'Keep the SW corner closed without a direct gate and add a solid compound wall with trees.',
    ),
  },
  {
    id: 'NNW',
    name: pair('வடக்கு வாயுத் தெருக்குத்து', 'North–NW street focus'),
    verdict: 'avoid',
    road: { x1: 94, y1: 28, x2: 94, y2: 72 },
    labelPos: { x: 94, y: 12 },
    about: pair(
      'வடக்கிலிருந்து வடமேற்கு (வாயு) பக்கமாக நேராக வரும் சாலை வீண் அலைச்சல், செலவு தரும் எனத் தவிர்க்கப்படுகிறது.',
      'A road hitting the north wall toward the NW corner (NNW) is traditionally avoided for restlessness and instability.',
    ),
    tip: pair(
      'சாலையின் நேர் எதிரில் தலைவாசல் வைக்காமல், வடகிழக்குப் பக்கமாக மாற்றி அமைப்பது நலம்.',
      'Shift the gate and main door away from the direct road line toward the NE side.',
    ),
  },
];
