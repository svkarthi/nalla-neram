import type { IconName } from '@core/components/ui';
import type { Bilingual } from '@core/i18n';
import { chandrashtamaRashi, DIRECTION_NAMES } from '@core/astro/dayExtras';
import { dayPanchang, moonRashiAt } from '@core/astro/panchang';
import type { Place } from '@core/astro/sunrise';
import { julianDay, weekdayOf, type CivilDate } from '@core/astro/time';

export type PalanTone = 'excellent' | 'good' | 'fair' | 'caution';

export type RasiPalanEntry = {
  rashi: number; // 0..11 (Mesham..Meenam)
  icon: IconName;
  house: number; // 1..12 Moon transit house from this Rashi
  tone: PalanTone;
  isChandrashtama: boolean;
  headline: Bilingual;
  summary: Bilingual;
  advice: Bilingual;
  luckyColor: Bilingual;
  luckyNumber: number;
  luckyDirection: Bilingual;
};

export type DailyRasiPalan = {
  date: CivilDate;
  weekday: number;
  moonRashi: number;
  nakshatra: number;
  chandrashtamaFor: number;
  entries: RasiPalanEntry[];
};

export const ZODIAC_ICONS: IconName[] = [
  'zodiac-aries',
  'zodiac-taurus',
  'zodiac-gemini',
  'zodiac-cancer',
  'zodiac-leo',
  'zodiac-virgo',
  'zodiac-libra',
  'zodiac-scorpio',
  'zodiac-sagittarius',
  'zodiac-capricorn',
  'zodiac-aquarius',
  'zodiac-pisces',
];

const LUCKY_COLORS: Bilingual[] = [
  { ta: 'குங்கும சிவப்பு', en: 'Crimson Red' },
  { ta: 'பால் வெள்ளை', en: 'Pearl White' },
  { ta: 'மரகத பச்சை', en: 'Emerald Green' },
  { ta: 'மஞ்சள்', en: 'Turmeric Yellow' },
  { ta: 'தங்க நிறம்', en: 'Temple Gold' },
  { ta: 'ஆகாச நீலம்', en: 'Sky Blue' },
  { ta: 'இளஞ்சிவப்பு', en: 'Lotus Pink' },
  { ta: 'காவி ஆரஞ்சு', en: 'Saffron Orange' },
  { ta: 'சந்தன நிறம்', en: 'Sandalwood' },
];

type HouseTemplate = {
  tone: PalanTone;
  headline: Bilingual;
  summary: Bilingual;
  advice: Bilingual;
};

/** Classical Chandra Gochara (Moon transit) phalan for houses 1..12 from Janma Rashi. */
const HOUSE_PALAN: Record<number, HouseTemplate> = {
  1: {
    tone: 'fair',
    headline: { ta: 'நிதானம் & சுய கவனம்', en: 'Calm Focus & Self-Care' },
    summary: {
      ta: 'சந்திரன் உங்கள் ராசியில் சஞ்சரிப்பதால் மனதில் புதிய எண்ணங்கள் தோன்றும். அவசரமின்றி நிதானமாகச் செயல்பட்டால் அனைத்து காரியங்களும் சீராக முடியும்.',
      en: 'With the Moon in your own sign, fresh thoughts arise. Moving calmly without haste keeps every task on track.',
    },
    advice: {
      ta: 'உணவிலும் ஓய்விலும் கவனம் செலுத்துங்கள்.',
      en: 'Pace yourself and stay mindful of rest and meals.',
    },
  },
  2: {
    tone: 'fair',
    headline: { ta: 'பேச்சில் இனிமை · சீரான வரவு', en: 'Measured Speech & Steady Flow' },
    summary: {
      ta: 'குடும்ப விஷயங்களில் விட்டுக்கொடுத்துச் செல்வது நல்லது. பண வரவு சீராக இருக்கும்; தேவையற்ற வாக்குவாதங்களைத் தவிர்த்தால் மனநிம்மதி நிலைக்கும்.',
      en: 'Patience in family matters brings harmony. Finances remain steady; avoiding sharp words keeps the day peaceful.',
    },
    advice: {
      ta: 'செலவுகளைத் திட்டமிட்டுச் செய்யுங்கள்.',
      en: 'Plan expenses thoughtfully before committing.',
    },
  },
  3: {
    tone: 'excellent',
    headline: { ta: 'வெற்றி & தன்னம்பிக்கை நாள்', en: 'Courage, Progress & Good News' },
    summary: {
      ta: 'முயற்சிகள் அனைத்தும் வெற்றியைத் தரும். சகோதரர்கள் மற்றும் நண்பர்களின் ஒத்துழைப்பு கிடைக்கும்; புதிய திட்டங்களைத் தொடங்க உகந்த நாள்.',
      en: 'Efforts bear strong results today. Support from siblings and friends flows easily — an auspicious day for fresh initiatives.',
    },
    advice: {
      ta: 'முக்கிய முடிவுகளைத் துணிந்து எடுங்கள்.',
      en: 'Step forward confidently on important tasks.',
    },
  },
  4: {
    tone: 'fair',
    headline: { ta: 'குடும்பம் & இல்லற கவனம்', en: 'Home Comfort & Patience' },
    summary: {
      ta: 'வீடு மற்றும் வாகனப் பணிகளில் கவனம் தேவைப்படும். பணிச்சுமை சற்று இருந்தாலும் மாலை நேரத்தில் மனநிம்மதியும் குடும்ப மகிழ்ச்சியும் கூடும்.',
      en: 'Home or vehicle chores may ask for attention. Even with a busy schedule, the evening brings warmth and relief.',
    },
    advice: {
      ta: 'தாயார் அல்லது பெரியோரின் ஆலோசனையைப் பெறுங்கள்.',
      en: 'Seek elders’ guidance for household decisions.',
    },
  },
  5: {
    tone: 'good',
    headline: { ta: 'புத்திசாலித்தனம் & ஆக்கப்பூர்வம்', en: 'Creativity & Clear Thinking' },
    summary: {
      ta: 'பிள்ளைகள் வழியில் மகிழ்ச்சியான செய்தி வரும். கலை, கல்வி மற்றும் திட்டமிடல் பணிகளில் சிறந்த முன்னேற்றம் காணப்படும்.',
      en: 'Pleasant news through family or children. Studies, creative work, and thoughtful planning show bright progress.',
    },
    advice: {
      ta: 'இஷ்ட தெய்வ வழிபாடு மனத் தெளிவைத் தரும்.',
      en: 'A brief prayer brings clarity and poise.',
    },
  },
  6: {
    tone: 'excellent',
    headline: { ta: 'தடை நீங்கும் · லாபகரமான நாள்', en: 'Obstacles Clear · Strong Gains' },
    summary: {
      ta: 'நீண்ட நாள் நிலுவையில் இருந்த பணிகள் வெற்றிகரமாக முடியும். போட்டி, கடன் மற்றும் உடல்நலத் தடைகள் விலகி உற்சாகம் பிறக்கும்.',
      en: 'Long-pending tasks reach completion. Competition, financial pressure, and fatigue ease, restoring energy.',
    },
    advice: {
      ta: 'பணியிடத்தில் உங்கள் திறமையை வெளிப்படுத்துங்கள்.',
      en: 'Use today’s momentum to close key deliverables.',
    },
  },
  7: {
    tone: 'good',
    headline: { ta: 'நல்லுறவு & மகிழ்ச்சியான சந்திப்பு', en: 'Harmony & Fruitful Meetings' },
    summary: {
      ta: 'கணவன்–மனைவி மற்றும் நண்பர்களிடையே அன்பு அதிகரிக்கும். கூட்டாண்மை, வியாபாரம் மற்றும் சிறு பயணங்கள் இனிமையாக அமையும்.',
      en: 'Warmth grows with spouse and close associates. Partnerships, business discussions, and short trips go smoothly.',
    },
    advice: {
      ta: 'புதிய தொடர்புகளை அன்புடன் வளர்த்துக் கொள்ளுங்கள்.',
      en: 'Nurture collaborations with openness.',
    },
  },
  8: {
    tone: 'caution',
    headline: { ta: 'சந்திராஷ்டமம் · கவனம் தேவை', en: 'Chandrashtamam · Go Gentle' },
    summary: {
      ta: 'இன்று சந்திராஷ்டமம் என்பதால் முக்கிய புதிய முயற்சிகள், பெரிய முதலீடுகள் மற்றும் அவசரப் பயணங்களைத் தவிர்ப்பது நல்லது. வழக்கமான பணிகளில் மட்டும் கவனம் செலுத்துங்கள்.',
      en: 'Chandrashtamam is active today. Postpone major new starts or large commitments and stick calmly to routine work.',
    },
    advice: {
      ta: 'கோளறு திருப்பதிகம் அல்லது இஷ்ட தெய்வ ஸ்லோகம் பாராயணம் செய்யுங்கள்.',
      en: 'Drive carefully and take a quiet moment for prayer.',
    },
  },
  9: {
    tone: 'good',
    headline: { ta: 'பாக்கியம் & தெய்வ அருள்', en: 'Blessings & Steady Fortune' },
    summary: {
      ta: 'பெரியோர்களின் ஆசியும் தெய்வ அருளும் துணை நிற்கும். ஆன்மிகப் பயணம், தான தர்மம் மற்றும் தொலைதூரத் தொடர்புகள் நன்மை தரும்.',
      en: 'Elders’ blessings and spiritual grace support your efforts. Temple visits, learning, and distant contacts prove rewarding.',
    },
    advice: {
      ta: 'தந்தை அல்லது குருமார்களின் ஆசியைப் பெறுங்கள்.',
      en: 'Honour mentors and follow ethical instincts.',
    },
  },
  10: {
    tone: 'good',
    headline: { ta: 'தொழில் உயர்வு & பாராட்டு', en: 'Career Recognition & Success' },
    summary: {
      ta: 'அலுவலகம் மற்றும் தொழிலில் உங்கள் உழைப்புக்கு உரிய மதிப்பும் பாராட்டும் கிடைக்கும். மேலதிகாரிகளின் ஆதரவுடன் முக்கிய இலக்குகளை அடைவீர்கள்.',
      en: 'Hard work earns appreciation at work or business. Support from seniors helps you hit key milestones.',
    },
    advice: {
      ta: 'நேர நிர்வாகத்துடன் செயல்பட்டால் கூடுதல் வெற்றி.',
      en: 'Stay organised to make the most of today’s goodwill.',
    },
  },
  11: {
    tone: 'excellent',
    headline: { ta: 'லாபம் & நிறைவு தரும் நாள்', en: 'Abundance & Fulfilment' },
    summary: {
      ta: 'எதிர்பார்த்த பண வரவும் நற்செய்தியும் தேடி வரும். நண்பர்கள் சந்திப்பும் சுப நிகழ்வுகளும் மனதை மகிழ்விக்கும் மிகச் சிறந்த நாள்.',
      en: 'Expected gains and cheerful news arrive. Gatherings with friends and auspicious developments make this an uplifting day.',
    },
    advice: {
      ta: 'நன்றியுடன் மகிழ்ச்சியைப் பகிர்ந்து கொள்ளுங்கள்.',
      en: 'Share your good fortune and celebrate wins.',
    },
  },
  12: {
    tone: 'fair',
    headline: { ta: 'சுப செலவு & அமைதி', en: 'Mindful Spending & Rest' },
    summary: {
      ta: 'சுப காரியங்கள் அல்லது குடும்பத் தேவைகளுக்காகச் செலவு ஏற்படலாம். அலைச்சலைக் குறைத்து அமைதியாகத் திட்டமிட்டால் நாளின் இறுதி இனிமையாகும்.',
      en: 'Expenses for family or good causes may arise. Avoid unnecessary rushing and prioritise peaceful rest.',
    },
    advice: {
      ta: 'தியானம் மற்றும் சேமிப்பு சிந்தனை நன்மை தரும்.',
      en: 'Keep budgets tidy and unwind early.',
    },
  },
};

const DIRECTION_LIST = Object.values(DIRECTION_NAMES);

/** Computes daily Rasi Palan for all 12 Rashis based on today's Moon transit (Chandra Gochara). */
export function rasiPalanForDay(date: CivilDate, place: Place): DailyRasiPalan {
  const p = dayPanchang(date, place);
  const wd = weekdayOf(date);
  const moonRashi = moonRashiAt(julianDay(p.sunrise));
  const nakshatra = p.nakshatra[0].index;
  const chandrashtamaFor = chandrashtamaRashi(moonRashi);

  const entries: RasiPalanEntry[] = Array.from({ length: 12 }, (_, rashi) => {
    const house = ((moonRashi - rashi + 12) % 12) + 1;
    const tpl = HOUSE_PALAN[house];
    const colorIdx = (rashi + wd + house) % LUCKY_COLORS.length;
    const luckyNumber = ((rashi + wd + date.d) % 9) + 1;
    const dirIdx = (rashi + house) % DIRECTION_LIST.length;
    return {
      rashi,
      icon: ZODIAC_ICONS[rashi],
      house,
      tone: tpl.tone,
      isChandrashtama: house === 8,
      headline: tpl.headline,
      summary: tpl.summary,
      advice: tpl.advice,
      luckyColor: LUCKY_COLORS[colorIdx],
      luckyNumber,
      luckyDirection: DIRECTION_LIST[dirIdx],
    };
  });

  return {
    date,
    weekday: wd,
    moonRashi,
    nakshatra,
    chandrashtamaFor,
    entries,
  };
}
