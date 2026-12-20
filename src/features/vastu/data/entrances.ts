import type { Bilingual, ZoneId } from './zones';

export type FacingDirection = 'E' | 'N' | 'S' | 'W';
export type EntranceVerdict = 'ucham' | 'caution' | 'neecham';

export type EntrancePada = {
  code: string; // e.g. 'E3'
  index: number; // 1..8 along the wall from `fromZone` to `toZone`
  name: Bilingual;
  verdict: EntranceVerdict;
  note: Bilingual;
};

export type FacingWall = {
  dir: FacingDirection;
  label: Bilingual;
  fromZone: ZoneId;
  toZone: ZoneId;
  summary: Bilingual;
  padas: EntrancePada[];
};

const pair = (ta: string, en: string): Bilingual => ({ ta, en });

/**
 * Classical 32-Pada Vastu Purusha Mandala outer-ring entrance positions.
 * Each cardinal wall is divided into 8 equal segments from `fromZone` to `toZone`
 * moving clockwise around the perimeter (NW→NE→SE→SW→NW).
 */
export const FACING_WALLS: Record<FacingDirection, FacingWall> = {
  E: {
    dir: 'E',
    label: pair('கிழக்கு', 'East'),
    fromZone: 'NE',
    toZone: 'SE',
    summary: pair(
      'கிழக்கு பார்த்த வீட்டில் E3 (ஜெயந்தன்), E4 (இந்திரன்) ஆகிய நடுப்பகுதிக்குச் சற்று வடகிழக்குப் பக்க வாசல்கள் மிக உச்சம்.',
      'For East-facing homes, E3 (Jayanta) and E4 (Indra) — just north of center toward NE — are the prime Ucham positions.',
    ),
    padas: [
      { code: 'E1', index: 1, name: pair('சிகி', 'Shikhi'), verdict: 'neecham', note: pair('வடகிழக்கு மூலைப் பகுதி; தலைவாசலுக்கு உகந்ததல்ல.', 'Extreme NE corner; not suitable for a main entrance.') },
      { code: 'E2', index: 2, name: pair('பர்ஜன்யன்', 'Parjanya'), verdict: 'neecham', note: pair('மரபுப்படி செலவுகள் மற்றும் அமைதியின்மையைக் கூட்டும் பகுதி.', 'Traditionally avoided due to excess expenses and restlessness.') },
      { code: 'E3', index: 3, name: pair('ஜெயந்தன்', 'Jayanta'), verdict: 'ucham', note: pair('வெற்றி, செல்வம் மற்றும் நல்ல வளர்ச்சிக்கு மிகச்சிறந்த உச்ச வாசல்.', 'Auspicious Ucham entrance associated with success, wealth, and growth.') },
      { code: 'E4', index: 4, name: pair('இந்திரன்', 'Indra'), verdict: 'ucham', note: pair('நற்பெயர், ஆரோக்கியம் மற்றும் சமூக மதிப்பைத் தரும் சிறந்த வாசல்.', 'Prime Ucham entrance associated with reputation, health, and support.') },
      { code: 'E5', index: 5, name: pair('சூரியன்', 'Surya'), verdict: 'caution', note: pair('நடுநிலை / எச்சரிக்கை; ஆற்றல் மிகுந்தாலும் கோபம், அலைச்சல் கூடலாம்.', 'Mixed; strong energy but traditionally noted for temper and friction.') },
      { code: 'E6', index: 6, name: pair('சத்யன்', 'Satya'), verdict: 'neecham', note: pair('வாக்குறுதிகள், ஒப்பந்தங்களில் தாமதம் தரும் எனத் தவிர்க்கப்படுகிறது.', 'Traditionally avoided for trust and commitment challenges.') },
      { code: 'E7', index: 7, name: pair('ப்ருஷன்', 'Bhrisha'), verdict: 'neecham', note: pair('பிடிவாதம் மற்றும் தேவையற்ற விவாதங்களைத் தவிர்க்க இங்கு வாசல் வேண்டாம்.', 'Avoided to prevent rigidity and avoidable disputes.') },
      { code: 'E8', index: 8, name: pair('அந்தரிக்ஷன்', 'Antariksha'), verdict: 'neecham', note: pair('தென்கிழக்கு மூலைப் பகுதி; தலைவாசலுக்குத் தவிர்க்க வேண்டும்.', 'Extreme SE corner; avoid for the main door.') },
    ],
  },
  N: {
    dir: 'N',
    label: pair('வடக்கு', 'North'),
    fromZone: 'NW',
    toZone: 'NE',
    summary: pair(
      'வடக்கு பார்த்த வீட்டில் N3 (முக்கியன்), N4 (பல்லாடன்), N5 (சோமன்) ஆகிய வாசல்கள் உச்சம்.',
      'For North-facing homes, N3 (Mukhya), N4 (Bhallata), and N5 (Soma) are the prime Ucham positions.',
    ),
    padas: [
      { code: 'N1', index: 1, name: pair('ரோகம்', 'Roga'), verdict: 'neecham', note: pair('வடமேற்கு மூலைப் பகுதி; தலைவாசலுக்கு உகந்ததல்ல.', 'Extreme NW corner; not recommended for a main entrance.') },
      { code: 'N2', index: 2, name: pair('நாகம்', 'Naga'), verdict: 'neecham', note: pair('மனக்கவலை, வீண் அலைச்சல் தரும் என மரபுப்படி தவிர்க்கப்படுகிறது.', 'Traditionally avoided for worry and unstable outcomes.') },
      { code: 'N3', index: 3, name: pair('முக்கியன்', 'Mukhya'), verdict: 'ucham', note: pair('பணப்புழக்கம், தொழில் வளர்ச்சிக்கு மிக உகந்த உச்ச வாசல்.', 'Auspicious Ucham entrance supporting income and steady progress.') },
      { code: 'N4', index: 4, name: pair('பல்லாடன்', 'Bhallata'), verdict: 'ucham', note: pair('குபேர நலன், சேமிப்பு மற்றும் செழிப்பைத் தரும் சிறந்த வாசல்.', 'Prime Ucham entrance associated with prosperity and abundance.') },
      { code: 'N5', index: 5, name: pair('சோமன்', 'Soma'), verdict: 'ucham', note: pair('மனநிம்மதி, குடும்ப ஒற்றுமை மற்றும் நல்வாழ்வுக்குச் சிறந்த வாசல்.', 'Auspicious Ucham entrance encouraging peace and family harmony.') },
      { code: 'N6', index: 6, name: pair('புஜங்கன்', 'Bhujaga'), verdict: 'neecham', note: pair('மற்றவர்களின் ஆதரவில் தடை ஏற்படும் எனத் தவிர்க்கப்படுகிறது.', 'Traditionally avoided due to strained external relationships.') },
      { code: 'N7', index: 7, name: pair('அதிதி', 'Aditi'), verdict: 'caution', note: pair('சில மரபுகளில் ஏற்கப்பட்டாலும் சில நூல்களில் தவிர்க்கப்படுகிறது; நிபுணர் ஆலோசனை நலம்.', 'Treated differently across traditions; verify locally before placing here.') },
      { code: 'N8', index: 8, name: pair('திதி', 'Diti'), verdict: 'neecham', note: pair('வடகிழக்கு மூலைப் பகுதி; தலைவாசலை மூலைக்குத் தள்ளாமல் உள்ளே அமைக்கவும்.', 'Extreme NE corner; shift the main door inward into N3–N5.') },
    ],
  },
  S: {
    dir: 'S',
    label: pair('தெற்கு', 'South'),
    fromZone: 'SE',
    toZone: 'SW',
    summary: pair(
      'தெற்கு பார்த்த வீட்டில் தென்கிழக்குப் பக்கமான S3 (விததன்), S4 (க்ருஹக்ஷதன்) ஆகியவை மட்டுமே உச்சம்.',
      'For South-facing homes, only S3 (Vitatha) and S4 (Grihakshata) toward the SE side are considered Ucham.',
    ),
    padas: [
      { code: 'S1', index: 1, name: pair('அனிலன்', 'Anila'), verdict: 'neecham', note: pair('தென்கிழக்கு மூலைப் பகுதி; தலைவாசலுக்கு உகந்ததல்ல.', 'Extreme SE corner; not suitable for a main entrance.') },
      { code: 'S2', index: 2, name: pair('பூஷன்', 'Pusha'), verdict: 'neecham', note: pair('பணியிட சிக்கல்கள் மற்றும் சஞ்சலத்தைக் கூட்டும் எனத் தவிர்க்கப்படுகிறது.', 'Traditionally avoided for work-related friction and instability.') },
      { code: 'S3', index: 3, name: pair('விததன்', 'Vitatha'), verdict: 'ucham', note: pair('தெற்கு திசையில் வளர்ச்சி மற்றும் செல்வத்திற்கு ஏற்ற உச்ச வாசல்.', 'Auspicious South Ucham entrance supporting growth and stability.') },
      { code: 'S4', index: 4, name: pair('க்ருஹக்ஷதன்', 'Grihakshata'), verdict: 'ucham', note: pair('தெற்கு பார்த்த வீடுகளுக்கு மிகச்சிறந்த, புகழ் தரும் உச்ச வாசல்.', 'Prime South Ucham entrance linked with recognition and prosperity.') },
      { code: 'S5', index: 5, name: pair('யமன்', 'Yama'), verdict: 'neecham', note: pair('நிதி அழுத்தம், கடன் சுமையைக் கூட்டும் எனத் தவிர்க்கப்படுகிறது.', 'Traditionally avoided due to financial pressure.') },
      { code: 'S6', index: 6, name: pair('கந்தர்வன்', 'Gandharva'), verdict: 'neecham', note: pair('தேவையற்ற செலவுகள், மனச் சோர்வைத் தவிர்க்க இங்கு வாசல் வேண்டாம்.', 'Traditionally avoided for erratic expenses and unrest.') },
      { code: 'S7', index: 7, name: pair('ப்ருங்கராஜன்', 'Bhringaraja'), verdict: 'neecham', note: pair('உழைப்புக்கேற்ற பலன் குறையும் எனத் தவிர்க்கப்படுகிறது.', 'Traditionally avoided as effort may not yield matching returns.') },
      { code: 'S8', index: 8, name: pair('ம்ருகன்', 'Mriga'), verdict: 'neecham', note: pair('தென்மேற்கு மூலைப் பகுதி; தலைவாசலுக்கு மிகக் கண்டிப்பாகத் தவிர்க்கவும்.', 'Extreme SW corner; strictly avoided for the main entrance.') },
    ],
  },
  W: {
    dir: 'W',
    label: pair('மேற்கு', 'West'),
    fromZone: 'SW',
    toZone: 'NW',
    summary: pair(
      'மேற்கு பார்த்த வீட்டில் W3 (புஷ்பதந்தன்), W4 (வருணன்) ஆகியவை உச்சம்; தென்மேற்கு மூலை தவிர்க்கவும்.',
      'For West-facing homes, W3 (Pushpadanta) and W4 (Varuna) are the prime Ucham positions; avoid the SW corner.',
    ),
    padas: [
      { code: 'W1', index: 1, name: pair('தௌவாரிகன்', 'Dauvarika'), verdict: 'neecham', note: pair('தென்மேற்கு மூலைப் பகுதி; தலைவாசலுக்கு உகந்ததல்ல.', 'Extreme SW corner; not suitable for a main entrance.') },
      { code: 'W2', index: 2, name: pair('சுக்ரீவன்', 'Sugriva'), verdict: 'neecham', note: pair('சில மரபுகளில் தவிர்க்கப்படும் தென்மேற்குப் பக்கப் பகுதி.', 'Traditionally avoided side toward the SW corner.') },
      { code: 'W3', index: 3, name: pair('புஷ்பதந்தன்', 'Pushpadanta'), verdict: 'ucham', note: pair('தொழில் லாபம், ஆதரவு மற்றும் முன்னேற்றத்திற்கு உச்ச வாசல்.', 'Auspicious West Ucham entrance for gains and steady support.') },
      { code: 'W4', index: 4, name: pair('வருணன்', 'Varuna'), verdict: 'ucham', note: pair('நிலைத்தன்மை, சேமிப்பு மற்றும் செழிப்பைத் தரும் சிறந்த வாசல்.', 'Prime West Ucham entrance associated with stability and wealth.') },
      { code: 'W5', index: 5, name: pair('அசுரன்', 'Asura'), verdict: 'neecham', note: pair('குழப்பம் மற்றும் தடைகளைக் கூட்டும் எனத் தவிர்க்கப்படுகிறது.', 'Traditionally avoided due to confusion and slow progress.') },
      { code: 'W6', index: 6, name: pair('ஷோஷன்', 'Shosha'), verdict: 'neecham', note: pair('பணத் தட்டுப்பாடு, வீண் விரயத்தைத் தவிர்க்க இங்கு வாசல் வேண்டாம்.', 'Traditionally avoided for resource drain and delays.') },
      { code: 'W7', index: 7, name: pair('பாபயக்ஷ்மன்', 'Papayakshma'), verdict: 'neecham', note: pair('உடல்நலக் கவனமும் மன அமைதியும் குறையும் எனத் தவிர்க்கப்படுகிறது.', 'Traditionally avoided for health and peace concerns.') },
      { code: 'W8', index: 8, name: pair('ரோகம்', 'Roga'), verdict: 'caution', note: pair('வடமேற்கு மூலை; சில தமிழ் மரபுகள் வடமேற்குப் பகுதியை ஏற்பினும், W3–W4 உச்சம் சிறந்தது.', 'Extreme NW corner; though some regional conventions allow NW doors, W3–W4 is preferred.') },
    ],
  },
};

export const FACING_ORDER: FacingDirection[] = ['E', 'N', 'S', 'W'];
