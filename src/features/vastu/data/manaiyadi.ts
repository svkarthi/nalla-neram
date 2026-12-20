import type { Bilingual } from '@core/i18n';

export type ManaiyadiRating = 'favourable' | 'mixed' | 'unfavourable';
export type ManaiyadiCheckStatus = ManaiyadiRating | 'unmapped';

export type ManaiyadiEntry = {
  feet: number;
  status: ManaiyadiRating;
  effect: Bilingual;
};

export type YogaDimension = {
  width: number;
  length: number;
  use: Bilingual;
};

export type RoomSizeRecommendation = {
  id: string;
  icon: 'bed-king-outline' | 'bed-outline' | 'sofa-outline' | 'stove' | 'hands-pray' | 'desk';
  room: Bilingual;
  sizes: { width: number; length: number }[];
  benefit: Bilingual;
};

export type ManaiyadiGuideline = {
  id: string;
  icon: 'ruler-square' | 'arrow-expand-horizontal' | 'check-decagram-outline' | 'arrow-up-down';
  title: Bilingual;
  body: Bilingual;
};

const pair = (ta: string, en: string): Bilingual => ({ ta, en });

/** Traditional associations for inside length and width, in whole feet (6–100). */
const FLOOR_ENTRIES: Record<number, Omit<ManaiyadiEntry, 'feet'>> = {
  6: { status: 'favourable', effect: pair('வீட்டில் நன்மையும் நல்வாழ்வும் உண்டாகும்.', 'Brings benefits and good fortune to the home.') },
  7: { status: 'unfavourable', effect: pair('பொருளாதார நெருக்கடி.', 'Financial hardship.') },
  8: { status: 'favourable', effect: pair('எண்ணியவை ஈடேறும்; பகை நீங்கி தொட்டது துலங்கும்.', 'Wishes are fulfilled; harmony and all-round progress grow.') },
  9: { status: 'unfavourable', effect: pair('ஆயுள் குறித்த அச்சமும் தொடரும் சிரமங்களும்.', 'Worries about longevity and recurring setbacks.') },
  10: { status: 'favourable', effect: pair('வளம், வேளாண்மை மற்றும் வாழ்வாதாரம் செழிக்கும்.', 'Prosperity, livelihood, and natural abundance flourish.') },
  11: { status: 'favourable', effect: pair('குழந்தைப் பாக்கியமும் குடும்ப வளர்ச்சியும் உண்டாகும்.', 'Blessed with children and joyful family growth.') },
  12: { status: 'unfavourable', effect: pair('சேமித்த செல்வத்தில் இழப்பு.', 'Loss of savings.') },
  13: { status: 'unfavourable', effect: pair('பகையும் சொத்து இழப்பும்.', 'Hostility and property losses.') },
  14: { status: 'unfavourable', effect: pair('பண இழப்பும் மனத் தடுமாற்றமும்.', 'Financial loss and indecision.') },
  15: { status: 'unfavourable', effect: pair('சேமிப்பில் தடை, அறம் சார்ந்த சிக்கல்கள்.', 'Difficulty saving and moral concerns.') },
  16: { status: 'favourable', effect: pair('செல்வம் சேரும்; பகை நீங்கி மனநிம்மதி கூடும்.', 'Wealth accumulates steadily and obstacles fade.') },
  17: { status: 'favourable', effect: pair('அரசனைப் போன்ற சுக வாழ்வும் வசதியும் கிடைக்கும்.', 'Comfortable, dignified living with abundant conveniences.') },
  18: { status: 'unfavourable', effect: pair('பெரும் இழப்பும் பெண்களின் உடல்நலம் குறித்த கவலையும்.', 'Heavy losses and worries about women’s wellbeing.') },
  19: { status: 'unfavourable', effect: pair('உயிர் குறித்த அச்சம்.', 'Concerns about personal safety.') },
  20: { status: 'favourable', effect: pair('தொழில், வியாபாரம் சிறக்கும்; இல்லத்தில் இன்பம் கூடும்.', 'Trade and work prosper; happiness fills the home.') },
  21: { status: 'favourable', effect: pair('தொடர் வளர்ச்சியும் பால்·உணவு வளமும் சிறக்கும்.', 'Steady growth and abundant nourishment in the household.') },
  22: { status: 'favourable', effect: pair('மதிப்பும் மரியாதையும் உயரும்; சுயமரியாதை நிலைக்கும்.', 'Commanding respect, dignity, and steady standing.') },
  23: { status: 'unfavourable', effect: pair('உடல்நலக் குறைவும் மனக்குழப்பமும்.', 'Illness and distress.') },
  24: { status: 'unfavourable', effect: pair('ஆயுள் குறித்த கவலை.', 'Concerns about lifespan.') },
  25: { status: 'unfavourable', effect: pair('துணைவரின் நலம் குறித்த கடும் கவலை.', 'Grave concerns for a spouse’s wellbeing.') },
  26: { status: 'mixed', effect: pair('செல்வம் சேரும்; எனினும் மனஅமைதியில் கவனம் தேவை (கலப்பு பலன்).', 'Good for wealth accumulation, though peace needs care (mixed).') },
  27: { status: 'mixed', effect: pair('புகழ் கூடுதல், விளைச்சலில் பின்னடைவு.', 'Greater recognition and setbacks in farming.') },
  28: { status: 'favourable', effect: pair('தெய்வ பலன் பெருகும்; நிறைவான வாழ்வு ஏற்படும்.', 'Divine grace increases, bringing a deeply fulfilling life.') },
  29: { status: 'favourable', effect: pair('செல்வம் சேரும்; குடும்ப வளமும் பாக்கியமும் கூடும்.', 'Wealth accumulates with family blessings and abundance.') },
  30: { status: 'favourable', effect: pair('வீட்டில் இலட்சுமி கடாட்சம் நிலைக்கும்.', 'Goddess Lakshmi’s grace and prosperity shine in the home.') },
  31: { status: 'favourable', effect: pair('இறையருளும் மனநிம்மதியும் உண்டாகும்.', 'Divine grace, spiritual strength, and peace prevail.') },
  32: { status: 'favourable', effect: pair('ஏற்றத்தாழ்வு இருந்தாலும் இறையருள் நிச்சயம் துணைநிற்கும்.', 'Through life’s ups and downs, divine grace steadily protects.') },
  33: { status: 'favourable', effect: pair('குடும்பமும் குலமும் உயரும்.', 'The family lineage prospers and rises in stature.') },
  34: { status: 'unfavourable', effect: pair('வீட்டை விட்டு வெளியேற வேண்டிய சூழல்.', 'Being compelled to leave the home.') },
  35: { status: 'favourable', effect: pair('இலட்சுமி கடாட்சமும் சுபிட்சமும் உண்டாகும்.', 'Auspicious blessings of Lakshmi and household abundance.') },
  36: { status: 'favourable', effect: pair('அதிகப்படியான புகழும் சமூகத்தில் உயர் நிலையும் உண்டாகும்.', 'Wide recognition and elevated standing in society.') },
  37: { status: 'favourable', effect: pair('இன்பமும் லாபமும் இரண்டும் நிலைக்கும்.', 'Both joy and steady gains remain assured.') },
  38: { status: 'unfavourable', effect: pair('தீய சக்திகள் குறித்த நம்பிக்கை.', 'Belief in adverse influences.') },
  39: { status: 'favourable', effect: pair('சுகமும் மனமகிழ்ச்சியும் நிறைந்த வாழ்வு.', 'Comfort, ease, and lasting contentment in the home.') },
  40: { status: 'unfavourable', effect: pair('மனச்சலிப்பும் சோர்வும்.', 'Discontent and fatigue.') },
  41: { status: 'favourable', effect: pair('செல்வமும் இன்பமும் இரண்டும் கூடும்.', 'Both material wealth and family happiness flourish.') },
  42: { status: 'favourable', effect: pair('மகாலட்சுமி வாசம் செய்யும் சிறந்த அளவு.', 'Highly auspicious — Goddess Mahalakshmi resides here.') },
  43: { status: 'unfavourable', effect: pair('வளர்ச்சியிலும் மதிப்பிலும் பின்னடைவு.', 'Limited prosperity and recognition.') },
  44: { status: 'unfavourable', effect: pair('கண்பார்வை குறித்த கவலை.', 'Worries about eyesight.') },
  45: { status: 'favourable', effect: pair('சகல பாக்கியங்களும் செழிப்பும் உண்டாகும்.', 'All forms of good fortune and well-being gather.') },
  46: { status: 'unfavourable', effect: pair('குடும்பம் இடம்பெயர வேண்டிய சூழல்.', 'Relocation of the household.') },
  47: { status: 'unfavourable', effect: pair('குடும்பத்தின் வருவாயில் நெருக்கடி.', 'Strain on the family finances.') },
  48: { status: 'unfavourable', effect: pair('தீ விபத்து குறித்த அச்சம்.', 'Concerns about fire accidents.') },
  49: { status: 'unfavourable', effect: pair('வறுமையைக் குறிக்கும் மூதேவி தொடர்பு.', 'Moodevi as a symbol of scarcity.') },
  50: { status: 'favourable', effect: pair('வளமும் குடும்பப் பாக்கியமும் பெருகும்.', 'Blessed with family prosperity and abundant resources.') },
  51: { status: 'unfavourable', effect: pair('வழக்கு, நீதிமன்றத் தகராறுகள்.', 'Litigation and disputes.') },
  52: { status: 'favourable', effect: pair('தானிய வளமும் உணவு செழிப்பும் அதிகரிக்கும்.', 'Grains, nourishment, and household supplies multiply.') },
  53: { status: 'unfavourable', effect: pair('தேவையற்ற செலவும் பண விரயமும்.', 'Unnecessary spending and dwindling resources.') },
  54: { status: 'favourable', effect: pair('வியாபார மற்றும் தொழில் லாபம் பெருகும்.', 'Profits, earnings, and gains multiply steadily.') },
  55: { status: 'unfavourable', effect: pair('உறவினர்களிடையே கருத்து வேறுபாடு.', 'Disagreements among relatives.') },
  56: { status: 'favourable', effect: pair('பிள்ளைகளால் நன்மையும் பெருமையும் உண்டாகும்.', 'Children bring pride, support, and success.') },
  57: { status: 'unfavourable', effect: pair('பிள்ளைப்பேறு குறித்த கவலை.', 'Concerns about having children.') },
  58: { status: 'unfavourable', effect: pair('விரோதமும் எதிர்ப்பும் கூடுதல்.', 'Growing opposition and resentment.') },
  59: { status: 'mixed', effect: pair('நன்மை தீமை அதிகம் இல்லாத மத்திம நிலை (யோக சேர்க்கையில் சிறக்கும்).', 'Balanced, moderate state (especially auspicious in Yoga pairs).') },
  60: { status: 'favourable', effect: pair('பொருள் சேர்க்கையும் சொத்து வளமும் உண்டாகும்.', 'Material wealth and lasting assets accumulate.') },
  61: { status: 'unfavourable', effect: pair('பகைமை தீவிரமாதல்.', 'Deepening rivalries.') },
  62: { status: 'unfavourable', effect: pair('வீட்டில் பொருள் பற்றாக்குறை.', 'Shortage of household resources.') },
  63: { status: 'unfavourable', effect: pair('குடியிருப்பை மாற்ற வேண்டிய நிலை.', 'Pressure to change residence.') },
  64: { status: 'favourable', effect: pair('சகல சம்பத்தும் ஐஸ்வரியமும் உண்டாகும்.', 'All forms of prosperity and abundance come together.') },
  65: { status: 'unfavourable', effect: pair('இல்லற உறவில் மனக்கசப்பு.', 'Strain in married life.') },
  66: { status: 'favourable', effect: pair('புத்திர பாக்கியமும் குடும்ப நலமும் ஏற்படும்.', 'Blessed with children, heirs, and family harmony.') },
  67: { status: 'unfavourable', effect: pair('வீட்டில் நீடிக்கும் அச்சம்.', 'Persistent unease at home.') },
  68: { status: 'favourable', effect: pair('தொழில் மற்றும் வருவாய் லாபம் பெருகும்.', 'Gains and business profits expand steadily.') },
  69: { status: 'unfavourable', effect: pair('தீயால் பொருட்சேதம் குறித்த கவலை.', 'Concerns about property damage from fire.') },
  70: { status: 'favourable', effect: pair('பிறருக்கு உதவும் கொடைத் தன்மையும் நன்மையும் உண்டாகும்.', 'Generous spirit with the means to help others.') },
  71: { status: 'favourable', effect: pair('ஆன்மீக மற்றும் உலகியல் யோகம் உண்டாகும்.', 'Spiritual and material fortune (Yoga) align well.') },
  72: { status: 'favourable', effect: pair('பாக்கியமும் வசதியான வளமான வாழ்வும் கிடைக்கும்.', 'Good fortune and a comfortable, abundant lifestyle.') },
  73: { status: 'favourable', effect: pair('வாகன வசதியும் செழிப்பான வாழ்வும் அமையும்.', 'Prosperous living with vehicles and royal comfort.') },
  74: { status: 'favourable', effect: pair('தொடர்ச்சியான அபிவிருத்தியும் முன்னேற்றமும் ஏற்படும்.', 'Strong, continuous advancement and development.') },
  75: { status: 'favourable', effect: pair('வீட்டில் சுகமும் அமைதியும் நிறைந்திருக்கும்.', 'Warmth, comfort, and peace fill the household.') },
  76: { status: 'unfavourable', effect: pair('துணையின்றித் தவிப்பும் அச்சமும்.', 'Insecurity and a lack of support.') },
  77: { status: 'favourable', effect: pair('தேவையான அனைத்தும் கிடைத்து செல்வம் பெருகும்.', 'Every need is met and wealth multiplies smoothly.') },
  78: { status: 'unfavourable', effect: pair('வருங்கால சந்ததியின் நலம் குறித்த கவலை.', 'Concerns for descendants.') },
  79: { status: 'favourable', effect: pair('கால்நடை, இயற்கை வளம் மற்றும் செழிப்பு பெருகும்.', 'Natural resources, livestock, and prosperity grow.') },
  80: { status: 'favourable', effect: pair('இலட்சுமி கடாட்சம் நிறைந்து வளம் பெருகும்.', 'Rich blessings of Goddess Lakshmi shower the house.') },
  81: { status: 'unfavourable', effect: pair('இடையூறும் அபாயம் குறித்த கவலையும்.', 'Worries about hazards and disruptions.') },
  82: { status: 'unfavourable', effect: pair('இயற்கைப் பேரிடரால் சேதம் குறித்த அச்சம்.', 'Concerns about damage from natural disasters.') },
  83: { status: 'unfavourable', effect: pair('மரணம் குறித்த அச்சம்.', 'Fear of mortality.') },
  84: { status: 'favourable', effect: pair('வருவாய் பெருகி சௌக்கியமான வாழ்வு உண்டாகும்.', 'Income grows along with health and ease of living.') },
  85: { status: 'favourable', effect: pair('மதிப்புமிக்க, வளமான வாழ்வு அமையும்.', 'Dignified, respected, and affluent living.') },
  86: { status: 'unfavourable', effect: pair('தொல்லைகளும் மனவருத்தமும் கூடுதல்.', 'Increasing troubles and grief.') },
  87: { status: 'favourable', effect: pair('பெருமை தரக்கூடிய பயணங்களும் வாய்ப்புகளும் ஏற்படும்.', 'Prestigious journeys and rewarding opportunities arise.') },
  88: { status: 'favourable', effect: pair('சௌக்கியமும் அமைதியான வாழ்வும் நிலைக்கும்.', 'Sustained comfort, health, and household harmony.') },
  89: { status: 'favourable', effect: pair('அடுத்தடுத்து வீடு·சொத்து சேர்க்கும் யோகம் உண்டாகும்.', 'Fortune to acquire or build multiple homes and assets.') },
  90: { status: 'favourable', effect: pair('உயர் யோகமும் சிறப்பான முன்னேற்றமும் ஏற்படும்.', 'Auspicious Yoga and steady upward progress.') },
  91: { status: 'favourable', effect: pair('விசுவாசமான, நல்ல மனிதர்களின் நட்பும் துணையும் கிடைக்கும்.', 'Company of loyal, trustworthy people and allies.') },
  92: { status: 'favourable', effect: pair('ஐஸ்வரியமும் செல்வ வளமும் பெருகும்.', 'Abundance, riches, and prosperity grow steadily.') },
  93: { status: 'mixed', effect: pair('பல ஊர்கள் அல்லது வெளிநாடுகளுக்குச் செல்லும் பயண வாய்ப்பு (கலப்பு).', 'Frequent travel across regions or abroad (mixed).') },
  94: { status: 'mixed', effect: pair('வெளியூர்·வெளிநாட்டில் வசிக்கும் சூழல்; மனஅமைதியில் கவனம் தேவை (கலப்பு).', 'Possibility of living away from home; balanced care advised (mixed).') },
  95: { status: 'favourable', effect: pair('தனம் மற்றும் நிதி வளம் பெருகும்.', 'Financial strength and wealth increase steadily.') },
  96: { status: 'unfavourable', effect: pair('உடைமைகளில் பெரும் இழப்பு.', 'Extensive loss of possessions.') },
  97: { status: 'favourable', effect: pair('நீர் சார்ந்த தொழில்கள் மற்றும் வர்த்தகம் நிலைக்கும்.', 'Water-related enterprises and trade thrive reliably.') },
  98: { status: 'favourable', effect: pair('வெளிநாடு செல்லும் வாய்ப்புகளும் வளர்ச்சியும் உண்டாகும்.', 'Favourable opportunities for foreign travel and growth.') },
  99: { status: 'favourable', effect: pair('சிறப்பான அந்தஸ்தும் தலைமைத்துவமும் நிலைக்கும்.', 'Distinguished status and natural leadership flourish.') },
  100: { status: 'favourable', effect: pair('எல்லா நலன்களும் முழுமையான ஆசியும் கிடைக்கும்.', 'Complete blessings and all-round well-being.') },
};

export const MANAIYADI_FLOOR_TABLE: ManaiyadiEntry[] = Object.entries(FLOOR_ENTRIES)
  .map(([feet, entry]) => ({ feet: Number(feet), ...entry }));

const FLOOR_BY_FEET = new Map<number, ManaiyadiEntry>(
  MANAIYADI_FLOOR_TABLE.map((entry) => [entry.feet, entry]),
);

export const FAVOURABLE_FLOOR_FEET: number[] = MANAIYADI_FLOOR_TABLE
  .filter((e) => e.status === 'favourable')
  .map((e) => e.feet);

/**
 * Wall height (floor-to-ceiling) Manaiyadi table for 6–30 ft.
 * Note: standard modern Tamil residential heights of 10, 11, and 12 ft are all Favourable.
 */
const WALL_HEIGHT_ENTRIES: Record<number, Omit<ManaiyadiEntry, 'feet'>> = {
  6: { status: 'favourable', effect: pair('நன்மை விளையும்; அமைதியும் நிம்மதியும் ஏற்படும்.', 'Brings goodness, peace, and tranquility.') },
  7: { status: 'unfavourable', effect: pair('குடும்பத்தில் பொருள் பற்றாக்குறை.', 'Household financial hardship.') },
  8: { status: 'favourable', effect: pair('சகல நன்மைகளும் சுபமும் உண்டாகும்.', 'All-round auspiciousness and positive results.') },
  9: { status: 'unfavourable', effect: pair('தொடரும் பண நெருக்கடி.', 'Recurring money problems.') },
  10: { status: 'favourable', effect: pair('மேன்மையும் உயர்வும் உண்டாகும் (நவீன வீடுகளுக்குச் சிறந்தது).', 'Prosperity and elevated status (ideal for modern rooms).') },
  11: { status: 'favourable', effect: pair('உடல் நலத்துக்கு உகந்தது; ஆரோக்கியம் காக்கும்.', 'Counted as good for household health and vitality.') },
  12: { status: 'favourable', effect: pair('உடல் நலத்துக்கு உகந்தது; காற்றோட்டமும் ஆரோக்கியமும் சிறக்கும்.', 'Good for health, comfort, and airy living spaces.') },
  13: { status: 'favourable', effect: pair('உடல் நலத்துக்கு உகந்தது; நோய்த் தாக்கம் குறையும்.', 'Supportive of steady health and well-being.') },
  14: { status: 'mixed', effect: pair('எளிமையான, அமைதியான வாழ்க்கை நிலை (கலப்பு).', 'Simple, modest, and steady lifestyle (mixed).') },
  15: { status: 'unfavourable', effect: pair('மன அமைதி குலைதல்.', 'Loss of peace of mind.') },
  16: { status: 'favourable', effect: pair('பணம் மற்றும் செல்வ வளம் பெருகும்.', 'Wealth and financial reserves multiply.') },
  17: { status: 'favourable', effect: pair('மேன்மையும் சிறந்த வளர்ச்சியும் உண்டாகும்.', 'Prosperity, excellence, and upward progress.') },
  18: { status: 'unfavourable', effect: pair('வீட்டைப் பராமரிப்பதில் பின்னடைவு.', 'Decline in the home’s condition.') },
  19: { status: 'unfavourable', effect: pair('வீடு சீர்குலைவது குறித்த கவலை.', 'Concern about the home falling into disrepair.') },
  20: { status: 'favourable', effect: pair('குடும்ப சந்தோஷம் நிலைத்திருக்கும்.', 'Lasting happiness and joy in the home.') },
  21: { status: 'favourable', effect: pair('யோகமும் நற்பலன்களும் உண்டாகும்.', 'Spiritual and material fortune (Yoga).') },
  22: { status: 'favourable', effect: pair('கௌரவமும் புகழும் உயரும்.', 'Honor, dignity, and reputation increase.') },
  23: { status: 'unfavourable', effect: pair('சிறப்பு நற்பலன் குறிக்கப்படவில்லை.', 'No particular benefit is associated with this height.') },
  24: { status: 'unfavourable', effect: pair('துணைவரின் நலம் குறித்த கடும் கவலை.', 'Grave concerns for a spouse’s wellbeing.') },
  25: { status: 'mixed', effect: pair('எளிமையான, நிதானமான வாழ்க்கை நிலை (கலப்பு).', 'Simple, modest lifestyle (mixed).') },
  26: { status: 'unfavourable', effect: pair('பிள்ளைகள் வளரும் காலத்தில் குடும்ப மகிழ்ச்சி குறைதல்.', 'Reduced household happiness while the children are growing up.') },
  27: { status: 'favourable', effect: pair('பணம் மற்றும் வளம் பெருகும்.', 'Money and resources grow steadily.') },
  28: { status: 'favourable', effect: pair('பணம் மற்றும் செல்வ வளம் பெருகும்.', 'Wealth and abundance multiply.') },
  29: { status: 'favourable', effect: pair('மேன்மையும் உயர்வும் உண்டாகும்.', 'Prosperity and excellence in the home.') },
  30: { status: 'favourable', effect: pair('மேன்மையும் நிறைவான வளர்ச்சியும் உண்டாகும்.', 'Prosperity, grace, and full excellence.') },
};

export const MANAIYADI_WALL_HEIGHT_TABLE: ManaiyadiEntry[] = Object.entries(WALL_HEIGHT_ENTRIES)
  .map(([feet, entry]) => ({ feet: Number(feet), ...entry }));

const WALL_HEIGHT_BY_FEET = new Map<number, ManaiyadiEntry>(
  MANAIYADI_WALL_HEIGHT_TABLE.map((entry) => [entry.feet, entry]),
);

export const FAVOURABLE_WALL_HEIGHT_FEET: number[] = MANAIYADI_WALL_HEIGHT_TABLE
  .filter((e) => e.status === 'favourable')
  .map((e) => e.feet);

/** The 11 classical Yoga Width × Length dimension pairs (யோக அளவுகள்). */
export const YOGA_DIMENSIONS: YogaDimension[] = [
  { width: 6, length: 8, use: pair('பூஜை அறை / படிப்பறை', 'Pooja room / Study') },
  { width: 8, length: 10, use: pair('சமையலறை / சிறிய அறை', 'Kitchen / Compact bedroom') },
  { width: 10, length: 16, use: pair('முதன்மைப் படுக்கையறை / ஹால்', 'Master bedroom / Living hall') },
  { width: 16, length: 21, use: pair('பெரிய வரவேற்பறை / சிறிய வீடு', 'Spacious hall / Compact home') },
  { width: 21, length: 30, use: pair('தனி வீடு (2 BHK)', 'Independent home') },
  { width: 30, length: 37, use: pair('நடுத்தர தனி வீடு', 'Medium family house') },
  { width: 37, length: 50, use: pair('பெரிய தனி வீடு', 'Large independent house') },
  { width: 39, length: 59, use: pair('விசாலமான இல்லம்', 'Spacious residence') },
  { width: 42, length: 59, use: pair('பெரிய இல்லம் / வில்லா', 'Grand villa residence') },
  { width: 50, length: 73, use: pair('பங்களா / பெரிய மனை', 'Bungalow / Large plot') },
  { width: 60, length: 80, use: pair('விசாலமான பங்களா / தோட்ட வீடு', 'Grand estate home') },
];

/** Practical room-by-room auspicious dimension suggestions for modern homes. */
export const ROOM_SIZE_RECOMMENDATIONS: RoomSizeRecommendation[] = [
  {
    id: 'masterBedroom',
    icon: 'bed-king-outline',
    room: pair('முதன்மைப் படுக்கையறை', 'Master Bedroom'),
    sizes: [{ width: 10, length: 16 }, { width: 16, length: 20 }, { width: 17, length: 21 }],
    benefit: pair('செல்வம், ஆரோக்கியம் மற்றும் இல்லற நல்லிணக்கம்.', 'Promotes wealth, rest, and marital harmony.'),
  },
  {
    id: 'childrenRoom',
    icon: 'bed-outline',
    room: pair('குழந்தைகள் அறை', 'Children’s Room'),
    sizes: [{ width: 10, length: 11 }, { width: 11, length: 16 }],
    benefit: pair('கல்வி வளர்ச்சி மற்றும் குழந்தைப் பாக்கியம்.', 'Supports learning, growth, and progeny blessings.'),
  },
  {
    id: 'livingRoom',
    icon: 'sofa-outline',
    room: pair('வரவேற்பறை / ஹால்', 'Living Hall'),
    sizes: [{ width: 16, length: 21 }, { width: 20, length: 30 }, { width: 21, length: 28 }],
    benefit: pair('செழிப்பு, வரவேற்பு மற்றும் சமூக அந்தஸ்து.', 'Attracts prosperity, warmth, and social standing.'),
  },
  {
    id: 'kitchen',
    icon: 'stove',
    room: pair('சமையலறை', 'Kitchen'),
    sizes: [{ width: 8, length: 10 }, { width: 10, length: 16 }],
    benefit: pair('குடும்ப ஆரோக்கியம் மற்றும் உணவு வளம்.', 'Supports family health and food abundance.'),
  },
  {
    id: 'poojaRoom',
    icon: 'hands-pray',
    room: pair('பூஜை அறை', 'Pooja Room'),
    sizes: [{ width: 6, length: 8 }, { width: 8, length: 10 }],
    benefit: pair('மனஅமைதி மற்றும் தெய்வ அருள்.', 'Fosters serenity and divine blessings.'),
  },
  {
    id: 'studyOffice',
    icon: 'desk',
    room: pair('படிப்பு / அலுவலக அறை', 'Study / Home Office'),
    sizes: [{ width: 10, length: 16 }, { width: 16, length: 21 }],
    benefit: pair('தொழில் வெற்றி மற்றும் நிதி வளர்ச்சி.', 'Supports focus, career progress, and financial growth.'),
  },
];

/** Key practical rules for applying Manaiyadi Sasthiram accurately. */
export const MANAIYADI_GUIDELINES: ManaiyadiGuideline[] = [
  {
    id: 'internal',
    icon: 'ruler-square',
    title: pair('அறையின் உள் அளவு (சுவர் தவிர்த்து)', 'Internal room size (excluding walls)'),
    body: pair(
      'ஒவ்வொரு அறைக்கும் சுவர் தடிமன் நீக்கிய உள் நீளம்·அகலத்தை அளக்கவும். மொத்த வீட்டின் வெளிப்புற அளவில் சுவர் தடிமன் சேரும்.',
      'Measure each room’s clear inside length and width (excluding wall thickness). Overall house size includes exterior walls.',
    ),
  },
  {
    id: 'minimum',
    icon: 'arrow-expand-horizontal',
    title: pair('குறைந்தபட்சம் 6 அடி', 'Minimum 6 feet'),
    body: pair(
      'கழிவறை தவிர எந்த அறையும் நீளம் அல்லது அகலத்தில் 6 அடிக்குக் குறைவாக இருக்கக் கூடாது என்பது மரபு விதி.',
      'By tradition, no habitable room (except bathrooms/toilets) should measure less than 6 feet on either side.',
    ),
  },
  {
    id: 'bothSides',
    icon: 'check-decagram-outline',
    title: pair('நீளம் · அகலம் இரண்டும் முக்கியம்', 'Both length & width matter'),
    body: pair(
      'நீளம், அகலம் இரண்டும் நல்ல அளவுகளில் இருப்பது சிறப்பு. எ.கா. 10 × 6 அடி சிறந்தது; 10 × 7 அடியைத் தவிர்த்து 10 × 8 அல்லது 10 × 16 ஆக்கலாம்.',
      'Choose favourable numbers for both sides — e.g. 10 × 6 ft is excellent, while 10 × 7 ft is better adjusted to 10 × 8 or 10 × 16 ft.',
    ),
  },
  {
    id: 'wallHeight',
    icon: 'arrow-up-down',
    title: pair('சுவர் உயரம் (10 · 11 · 12 அடி சிறப்பு)', 'Wall height (10, 11 & 12 ft ideal)'),
    body: pair(
      'நவீன வீடுகளில் பொதுவாக அமைக்கப்படும் 10, 11, 12 அடி சுவர் உயரங்கள் அனைத்தும் மனையடி சாஸ்திரப்படி நல்ல அளவுகளே.',
      'Common modern residential ceiling heights of 10, 11, and 12 feet are all classed as favourable in Manaiyadi Sasthiram.',
    ),
  },
];

export type MeasureAssessment = {
  status: ManaiyadiCheckStatus;
  effect?: Bilingual;
  alternatives: number[];
};

function evaluateAgainstTable(
  feet: string,
  inches: string,
  minFeet: number,
  maxFeet: number,
  byFeet: Map<number, ManaiyadiEntry>,
  favourableList: number[],
): MeasureAssessment | null {
  if (!/^\d{1,3}$/.test(feet) || !/^\d{0,2}$/.test(inches) || Number(inches) > 11) return null;
  const value = Number(feet) + Number(inches) / 12;
  if (!(value > 0)) return null;
  const lower = favourableList.filter((size) => size < value).at(-1);
  const upper = favourableList.find((size) => size > value);
  const alternatives = [lower, upper].filter((size): size is number => size !== undefined);
  if (value < minFeet || value > maxFeet || Number(inches) !== 0) {
    return { status: 'unmapped', alternatives };
  }
  const entry = byFeet.get(value);
  if (!entry) return { status: 'unmapped', alternatives };
  return {
    status: entry.status,
    effect: entry.effect,
    alternatives,
  };
}

/** Evaluates a room/house length or width (6–100 ft) against the Manaiyadi floor table. */
export function checkFloorSize(feet: string, inches: string): MeasureAssessment | null {
  return evaluateAgainstTable(feet, inches, 6, 100, FLOOR_BY_FEET, FAVOURABLE_FLOOR_FEET);
}

/** Evaluates a floor-to-ceiling wall height (6–30 ft) against the Manaiyadi wall-height table. */
export function checkWallHeight(feet: string, inches: string): MeasureAssessment | null {
  return evaluateAgainstTable(feet, inches, 6, 30, WALL_HEIGHT_BY_FEET, FAVOURABLE_WALL_HEIGHT_FEET);
}

/** Returns the matching Yoga dimension pair if (a, b) matches in either width/length order. */
export function matchYogaDimension(a: number, b: number): YogaDimension | null {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return null;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return YOGA_DIMENSIONS.find((y) => y.width === lo && y.length === hi) ?? null;
}

/** Suggests the closest classical Yoga dimension pair to the given dimensions (a, b). */
export function nearestYogaDimension(a: number, b: number): YogaDimension {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  let best = YOGA_DIMENSIONS[0];
  let bestDist = Infinity;
  for (const y of YOGA_DIMENSIONS) {
    const dist = Math.abs(y.width - lo) + Math.abs(y.length - hi);
    if (dist < bestDist) {
      bestDist = dist;
      best = y;
    }
  }
  return best;
}
