import { daysInMonth } from '@core/astro/time';
import type { Bilingual } from '@core/i18n';

export type NumerologySystem = 'chaldean' | 'pythagorean';
export type MatchLevel = 'friendly' | 'neutral' | 'careful';

export const MIN_BIRTH_YEAR = 1900;

/**
 * Chaldean (கால்டியன்) letter values (1–8; no letter maps to 9).
 * Standard system widely used across Tamil Nadu for English-spelled names.
 */
export const CHALDEAN_VALUES: Readonly<Record<string, number>> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

/** Pythagorean (பைதாகரஸ்) letter values (1–9 cycle). */
export const PYTHAGOREAN_VALUES: Readonly<Record<string, number>> = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9,
};

export function getLetterTable(system: NumerologySystem): Readonly<Record<string, number>> {
  return system === 'chaldean' ? CHALDEAN_VALUES : PYTHAGOREAN_VALUES;
}

/** Reduce any positive integer to a single digit 1–9 by repeated digit summation. */
export function reduceToSingle(value: number): number {
  let n = Math.abs(Math.trunc(value));
  if (n === 0) return 0;
  while (n > 9) {
    let sum = 0;
    while (n > 0) {
      sum += n % 10;
      n = Math.floor(n / 10);
    }
    n = sum;
  }
  return n;
}

function sumDigits(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    sum += Number(digits[i]);
  }
  return sum;
}

export type NumberProfile = {
  number: number;
  planet: Bilingual;
  friendly: readonly number[];
  neutral: readonly number[];
  careful: readonly number[];
  keywords: Bilingual;
  summary: Bilingual;
};

/**
 * Traditional directional planetary-friendship reference for numbers 1–9.
 *
 * Reference & Convention:
 * - Derived from the classical South Indian / Tamil Chaldean–Vedic planetary friendship
 *   table (Naisargika Graha Maitri / Sankhya Shastra mapping: 1=Sun, 2=Moon, 3=Jupiter,
 *   4=Rahu, 5=Mercury, 6=Venus, 7=Ketu, 8=Saturn, 9=Mars).
 * - Each entry describes relationships starting FROM `baseNumber` (e.g. Birth Number
 *   or Life Path Number) toward `targetRoot` (1–9).
 * - Every target 1–9 appears exactly once across `friendly`, `neutral`, and `careful`.
 * - Asymmetric pairs (for example 4 → 1 friendly while 1 → 4 neutral) reflect traditional
 *   directional planetary friendships rather than a symmetric matrix.
 * - Reviewed self-pairings: 4 → 4 is neutral (Rahu self-resonance), 9 → 9 is friendly
 *   (Mars self-harmony), and 8 → 8 is careful (Saturn double-load).
 */
export const NUMBER_PROFILES: Readonly<Record<number, NumberProfile>> = {
  1: {
    number: 1,
    planet: { ta: 'சூரியன்', en: 'Sun' },
    friendly: [1, 2, 3, 5, 9],
    neutral: [4, 7],
    careful: [6, 8],
    keywords: { ta: 'தலைமை · தன்னம்பிக்கை · புதுமை', en: 'Leadership · Confidence · Initiative' },
    summary: {
      ta: 'தன்னம்பிக்கை, சுய முயற்சி மற்றும் தலைமைப் பண்பை ஆதரிக்கும் எண். புதிய திட்டங்கள் மற்றும் முன்னேற்ற முயற்சிகளுக்கு ஏற்றது.',
      en: 'Supports self-confidence, initiative, and leadership. Well suited for starting new efforts and independent roles.',
    },
  },
  2: {
    number: 2,
    planet: { ta: 'சந்திரன்', en: 'Moon' },
    friendly: [1, 2, 3, 5],
    neutral: [6, 7, 8],
    careful: [4, 9],
    keywords: { ta: 'அமைதி · ஒத்துழைப்பு · கற்பனை', en: 'Calm · Cooperation · Intuition' },
    summary: {
      ta: 'சாந்தம், புரிந்துணர்வு மற்றும் குழு ஒத்துழைப்பை வளர்க்கும் எண். குடும்பம் மற்றும் மக்கள் தொடர்புள்ள பணிகளுக்கு உகந்தது.',
      en: 'Encourages calm balance, empathy, and teamwork. Helpful for family life and people-oriented work.',
    },
  },
  3: {
    number: 3,
    planet: { ta: 'குரு (வியாழன்)', en: 'Jupiter' },
    friendly: [1, 2, 3, 9],
    neutral: [5, 7, 8],
    careful: [4, 6],
    keywords: { ta: 'அறிவு · வளர்ச்சி · வழிகாட்டல்', en: 'Wisdom · Growth · Guidance' },
    summary: {
      ta: 'கல்வி, ஆலோசனை மற்றும் நேர்மறை வளர்ச்சியைக் குறிக்கும் எண். ஒழுக்கத்துடன் செயல்பட நல்ல பலன்கள் தரும்.',
      en: 'Represents learning, wisdom, and steady growth. Brings good results when paired with discipline.',
    },
  },
  4: {
    number: 4,
    planet: { ta: 'ராகு', en: 'Rahu' },
    friendly: [1, 5, 6, 7, 8],
    neutral: [3, 4],
    careful: [2, 9],
    keywords: { ta: 'உழைப்பு · ஒழுங்கு · நடைமுறை', en: 'Effort · Structure · Practicality' },
    summary: {
      ta: 'கடின உழைப்பு, திட்டமிடல் மற்றும் மாறுபட்ட சிந்தனையைத் தூண்டும் எண். நிதானமான முடிவெடுத்தல் சிறந்த பலன் தரும்.',
      en: 'Favors hard work, structure, and unconventional thinking. Steady, patient decisions work best with this number.',
    },
  },
  5: {
    number: 5,
    planet: { ta: 'புதன்', en: 'Mercury' },
    friendly: [1, 2, 3, 5, 6, 8],
    neutral: [4, 7, 9],
    careful: [],
    keywords: { ta: 'வேகம் · தொடர்பு · வணிகம்', en: 'Adaptability · Communication · Commerce' },
    summary: {
      ta: 'பேச்சுத்திறன், பயணம் மற்றும் வணிக வளர்ச்சிக்கு மிகவும் உகந்த சமநிலை எண். பல எண்களுடனும் இணக்கமாகச் செயல்படும்.',
      en: 'A versatile, balanced number favoring communication, travel, and business. Blends well with most birth numbers.',
    },
  },
  6: {
    number: 6,
    planet: { ta: 'சுக்கிரன்', en: 'Venus' },
    friendly: [4, 5, 6, 8, 9],
    neutral: [2, 7],
    careful: [1, 3],
    keywords: { ta: 'அன்பு · வசதி · கலை', en: 'Harmony · Comfort · Creativity' },
    summary: {
      ta: 'குடும்ப ஒற்றுமை, வசதி, கலை மற்றும் வாகனப் பயன்பாட்டிற்குப் பிரபலமான எண். அழகியலையும் அமைதியையும் தரும்.',
      en: 'Popular for harmony, comfort, creativity, and vehicles. Encourages ease, aesthetics, and warm relationships.',
    },
  },
  7: {
    number: 7,
    planet: { ta: 'கேது', en: 'Ketu' },
    friendly: [1, 2, 4, 5, 6],
    neutral: [3, 7, 8],
    careful: [9],
    keywords: { ta: 'ஆய்வு · ஆன்மீகம் · சிந்தனை', en: 'Insight · Reflection · Spirituality' },
    summary: {
      ta: 'ஆழ்ந்த சிந்தனை, ஆராய்ச்சி மற்றும் ஆன்மீக நாட்டத்தை வளர்க்கும் எண். நிதானமான, தெளிவான பாதைக்கு உகந்தது.',
      en: 'Supports deep thinking, research, and spiritual reflection. Well suited for quiet focus and analytical pursuits.',
    },
  },
  8: {
    number: 8,
    planet: { ta: 'சனி', en: 'Saturn' },
    friendly: [4, 5, 6, 7],
    neutral: [3],
    careful: [1, 2, 8, 9],
    keywords: { ta: 'பொறுமை · நிலைத்தன்மை · நீதி', en: 'Patience · Stability · Responsibility' },
    summary: {
      ta: 'நீண்டகால உழைப்பு, பொறுப்பு மற்றும் நிலைத்தன்மையின் எண். பொறுமையாகவும் நேர்மையாகவும் செயல்பட்டால் உறுதியான உயர்வு தரும்.',
      en: 'Stands for patience, responsibility, and lasting effort. Rewards steady integrity and long-term planning.',
    },
  },
  9: {
    number: 9,
    planet: { ta: 'செவ்வாய்', en: 'Mars' },
    friendly: [1, 2, 3, 5, 6, 9],
    neutral: [7],
    careful: [4, 8],
    keywords: { ta: 'துணிவு · ஆற்றல் · சேவை', en: 'Courage · Energy · Service' },
    summary: {
      ta: 'உற்சாகம், துணிச்சல் மற்றும் பாதுகாப்பு உணர்வைத் தரும் எண். ஆற்றலைச் சரியான திசையில் பயன்படுத்த நல்ல பலன் தரும்.',
      en: 'Brings energy, courage, and a protective spirit. Most helpful when channelled calmly toward constructive goals.',
    },
  },
};

export type BreakdownItem = {
  char: string;
  value: number;
};

export type NameError = 'containsDigits' | 'containsNonLatin' | 'noLetters';

export type NameNumerologyResult = {
  valid: boolean;
  error: NameError | null;
  raw: string;
  normalized: string;
  system: NumerologySystem;
  items: BreakdownItem[];
  compound: number;
  root: number;
};

/**
 * Compute name numerology strictly for English letters (A–Z).
 * Spaces, periods (initials), hyphens, and apostrophes are allowed separators.
 * Digits and non-Latin scripts withhold the result until corrected.
 */
export function computeNameNumerology(raw: string, system: NumerologySystem = 'chaldean'): NameNumerologyResult | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const table = getLetterTable(system);
  const items: BreakdownItem[] = [];
  let hasDigits = false;
  let hasNonLatin = false;

  for (const ch of trimmed) {
    if (ch === ' ' || ch === '.' || ch === '-' || ch === "'") continue;
    const upper = ch.toUpperCase();
    if (upper in table) {
      items.push({ char: upper, value: table[upper] });
    } else if (upper >= '0' && upper <= '9') {
      hasDigits = true;
    } else {
      hasNonLatin = true;
    }
  }

  if (hasDigits) {
    return {
      valid: false,
      error: 'containsDigits',
      raw: trimmed,
      normalized: '',
      system,
      items: [],
      compound: 0,
      root: 0,
    };
  }

  if (hasNonLatin) {
    return {
      valid: false,
      error: 'containsNonLatin',
      raw: trimmed,
      normalized: '',
      system,
      items: [],
      compound: 0,
      root: 0,
    };
  }

  if (items.length === 0) {
    return {
      valid: false,
      error: 'noLetters',
      raw: trimmed,
      normalized: '',
      system,
      items: [],
      compound: 0,
      root: 0,
    };
  }

  const compound = items.reduce((acc, item) => acc + item.value, 0);
  return {
    valid: true,
    error: null,
    raw: trimmed,
    normalized: items.map((i) => i.char).join(''),
    system,
    items,
    compound,
    root: reduceToSingle(compound),
  };
}

export type VehicleError =
  | 'unsupportedChars'
  | 'noDigits'
  | 'endingInLetters'
  | 'missingSerial'
  | 'ambiguousSerial'
  | 'serialTooLong'
  | 'splitSerial'
  | 'zeroFinalDigits';

export type VehicleNumerologyResult = {
  valid: boolean;
  error: VehicleError | null;
  raw: string;
  compact: string;
  system: NumerologySystem;
  hasLetters: boolean;
  shortSerial: boolean;
  lastDigits: string;
  lastDigitsItems: BreakdownItem[];
  lastDigitsCompound: number;
  lastDigitsRoot: number;
  digitsOnly: string;
  digitsOnlyCompound: number;
  digitsOnlyRoot: number;
  fullItems: BreakdownItem[];
  fullCompound: number;
  fullRoot: number;
};

/**
 * Vehicle registration numerology preserving explicit separator boundaries.
 * - Supported characters: English letters (A–Z), digits (0–9), spaces, and hyphens (-).
 * - Preserves space/hyphen group boundaries so short serials (`TN 01 23`, `TN 01 123`, `TN 01 000`)
 *   never merge with the RTO office code (`01`).
 * - For compact single-token plates without series letters (e.g. `TN091234`), takes the trailing
 *   4-digit serial; for ambiguous compact 5-digit runs (`TN01123`), requests a space/hyphen or
 *   zero-padded 4-digit serial.
 * - `000` / `0000` reports `zeroFinalDigits` instead of falling back to full plate.
 */
export function computeVehicleNumerology(raw: string, system: NumerologySystem = 'chaldean'): VehicleNumerologyResult | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const table = getLetterTable(system);
  const upper = trimmed.toUpperCase();
  const compact = upper.replace(/[\s-]+/g, '');

  const baseInvalid = (error: VehicleError): VehicleNumerologyResult => ({
    valid: false,
    error,
    raw: upper,
    compact,
    system,
    hasLetters: /[A-Z]/.test(compact),
    shortSerial: false,
    lastDigits: '',
    lastDigitsItems: [],
    lastDigitsCompound: 0,
    lastDigitsRoot: 0,
    digitsOnly: '',
    digitsOnlyCompound: 0,
    digitsOnlyRoot: 0,
    fullItems: [],
    fullCompound: 0,
    fullRoot: 0,
  });

  if (!compact) return baseInvalid('noDigits');
  if (/[^A-Z0-9\s-]/.test(upper)) return baseInvalid('unsupportedChars');

  const digitsOnly = (compact.match(/\d/g) ?? []).join('');
  if (!digitsOnly) return baseInvalid('noDigits');

  const tokens = upper.split(/[\s-]+/).filter(Boolean);
  const lastToken = tokens[tokens.length - 1] ?? '';
  const trailingMatch = lastToken.match(/(\d+)$/);
  if (!trailingMatch) return baseInvalid('endingInLetters');

  const trailing = trailingMatch[1];
  let lastDigits: string;

  // Plates with only leading state letters + digits (no series letters like AB) need
  // either an explicit separator between RTO and serial (`TN 01 123`) or a 6-digit
  // 2-digit-RTO + 4-digit-serial block (`TN091234`).
  if (/^[A-Z]{2}\d+$/.test(compact)) {
    const digitGroups = upper.match(/\d+/g) ?? [];
    if (digitGroups.length === 1) {
      const onlyGroup = digitGroups[0];
      if (onlyGroup.length <= 2) return baseInvalid('missingSerial');
      if (onlyGroup.length <= 5) return baseInvalid('ambiguousSerial');
      if (onlyGroup.length > 6) return baseInvalid('serialTooLong');
      lastDigits = onlyGroup.slice(-4);
    } else if (digitGroups.length > 2) {
      return baseInvalid('splitSerial');
    } else {
      if (trailing.length > 4) return baseInvalid('serialTooLong');
      lastDigits = trailing;
    }
  } else {
    // Inspect the entire serial substring after the last letter (so digits attached to series
    // letters like `TN 01 AB12 34`, `TN01AB12-34`, or `TN 01 AB1234 5` are never skipped).
    const lastLetterPos = upper.search(/[A-Z][^A-Z]*$/);
    const serialRegion = lastLetterPos >= 0 ? upper.slice(lastLetterPos + 1) : upper;
    const serialGroups = serialRegion.match(/\d+/g) ?? [];
    if (serialGroups.length > 1) return baseInvalid('splitSerial');
    const serial = serialGroups[0] ?? trailing;
    if (serial.length > 4) return baseInvalid('serialTooLong');
    lastDigits = serial;
  }
  const shortSerial = lastDigits.length < 4;

  const lastDigitsItems: BreakdownItem[] = Array.from(lastDigits).map((d) => ({
    char: d,
    value: Number(d),
  }));
  const lastDigitsCompound = sumDigits(lastDigits);
  const lastDigitsRoot = reduceToSingle(lastDigitsCompound);

  const digitsOnlyCompound = sumDigits(digitsOnly);
  const digitsOnlyRoot = reduceToSingle(digitsOnlyCompound);

  const fullItems: BreakdownItem[] = [];
  let hasLetters = false;
  for (const ch of compact) {
    if (ch >= '0' && ch <= '9') {
      fullItems.push({ char: ch, value: Number(ch) });
    } else if (ch in table) {
      hasLetters = true;
      fullItems.push({ char: ch, value: table[ch] });
    }
  }
  const fullCompound = fullItems.reduce((acc, item) => acc + item.value, 0);
  const fullRoot = reduceToSingle(fullCompound);

  if (lastDigitsRoot === 0) {
    return {
      valid: false,
      error: 'zeroFinalDigits',
      raw: upper,
      compact,
      system,
      hasLetters,
      shortSerial,
      lastDigits,
      lastDigitsItems,
      lastDigitsCompound: 0,
      lastDigitsRoot: 0,
      digitsOnly,
      digitsOnlyCompound,
      digitsOnlyRoot,
      fullItems,
      fullCompound,
      fullRoot,
    };
  }

  return {
    valid: true,
    error: null,
    raw: upper,
    compact,
    system,
    hasLetters,
    shortSerial,
    lastDigits,
    lastDigitsItems,
    lastDigitsCompound,
    lastDigitsRoot,
    digitsOnly,
    digitsOnlyCompound,
    digitsOnlyRoot,
    fullItems,
    fullCompound,
    fullRoot,
  };
}

export type OtherNumberError = 'unsupportedChars' | 'noValues' | 'zeroTotal';

export type NumberNumerologyResult = {
  valid: boolean;
  error: OtherNumberError | null;
  raw: string;
  system: NumerologySystem;
  items: BreakdownItem[];
  compound: number;
  root: number;
  hasLetters: boolean;
};

/** Compute numerology total & single digit for phone numbers, house door numbers, or lucky numbers. */
export function computeNumberNumerology(raw: string, system: NumerologySystem = 'chaldean'): NumberNumerologyResult | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const table = getLetterTable(system);
  const items: BreakdownItem[] = [];
  let hasLetters = false;

  for (const ch of trimmed) {
    if (/[\s\-+./()]/.test(ch)) continue;
    const upper = ch.toUpperCase();
    if (upper >= '0' && upper <= '9') {
      items.push({ char: upper, value: Number(upper) });
    } else if (upper in table) {
      hasLetters = true;
      items.push({ char: upper, value: table[upper] });
    } else {
      return {
        valid: false,
        error: 'unsupportedChars',
        raw: trimmed,
        system,
        items: [],
        compound: 0,
        root: 0,
        hasLetters,
      };
    }
  }

  if (items.length === 0) {
    return {
      valid: false,
      error: 'noValues',
      raw: trimmed,
      system,
      items: [],
      compound: 0,
      root: 0,
      hasLetters: false,
    };
  }

  const compound = items.reduce((acc, item) => acc + item.value, 0);
  const root = reduceToSingle(compound);
  if (root === 0) {
    return {
      valid: false,
      error: 'zeroTotal',
      raw: trimmed,
      system,
      items,
      compound: 0,
      root: 0,
      hasLetters,
    };
  }

  return {
    valid: true,
    error: null,
    raw: trimmed,
    system,
    items,
    compound,
    root,
    hasLetters,
  };
}

export type BirthDateParts = {
  day: number;
  month: number;
  year: number;
};

export type BirthNumbers = BirthDateParts & {
  birthNumber: number;
  lifePathNumber: number;
};

export function getLocalToday(now: Date = new Date()): BirthDateParts {
  return {
    day: now.getDate(),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  };
}

export function isValidCalendarDate(day: number, month: number, year: number): boolean {
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) return false;
  if (month < 1 || month > 12) return false;
  const max = daysInMonth(year, month);
  return day >= 1 && day <= max;
}

export function isValidBirthDate(
  day: number,
  month: number,
  year: number,
  today: BirthDateParts = getLocalToday(),
): boolean {
  if (year < MIN_BIRTH_YEAR || year > today.year) return false;
  if (!isValidCalendarDate(day, month, year)) return false;
  if (year === today.year) {
    if (month > today.month) return false;
    if (month === today.month && day > today.day) return false;
  }
  return true;
}

export function computeBirthNumbers(
  day: number,
  month: number,
  year: number,
  today: BirthDateParts = getLocalToday(),
): BirthNumbers | null {
  if (!isValidBirthDate(day, month, year, today)) return null;
  const birthNumber = reduceToSingle(day);
  const fullDateDigits = `${day}${month}${year}`;
  const lifePathNumber = reduceToSingle(sumDigits(fullDateDigits));
  return { day, month, year, birthNumber, lifePathNumber };
}

export function matchSingle(baseNumber: number, targetRoot: number): MatchLevel {
  const profile = NUMBER_PROFILES[baseNumber];
  if (!profile) return 'neutral';
  if (profile.friendly.includes(targetRoot)) return 'friendly';
  if (profile.careful.includes(targetRoot)) return 'careful';
  return 'neutral';
}

export type MatchEvaluation = {
  overall: MatchLevel;
  vsBirth: MatchLevel;
  vsLifePath: MatchLevel;
  note: Bilingual;
};

const MATCH_NOTES: Readonly<Record<`${MatchLevel}:${MatchLevel}`, { overall: MatchLevel; note: Bilingual }>> = {
  'friendly:friendly': {
    overall: 'friendly',
    note: {
      ta: 'பிறவி எண் மற்றும் விதி எண் ஆகிய இரண்டிற்கும் நட்பான எண்.',
      en: 'Friendly with both your Birth Number and Life Path Number.',
    },
  },
  'friendly:neutral': {
    overall: 'friendly',
    note: {
      ta: 'பிறவி எண்ணுக்கு நட்பாகவும், விதி எண்ணுக்கு நடுநிலையாகவும் உள்ள எண்.',
      en: 'Friendly with your Birth Number and neutral with your Life Path Number.',
    },
  },
  'neutral:friendly': {
    overall: 'friendly',
    note: {
      ta: 'பிறவி எண்ணுக்கு நடுநிலையாகவும், விதி எண்ணுக்கு நட்பாகவும் உள்ள எண்.',
      en: 'Neutral with your Birth Number and friendly with your Life Path Number.',
    },
  },
  'friendly:careful': {
    overall: 'neutral',
    note: {
      ta: 'பிறவி எண்ணுக்கு நட்பாகவும், விதி எண்ணுக்குக் கவனிக்க வேண்டியதாகவும் உள்ள கலவையான எண்.',
      en: 'Friendly with your Birth Number, but careful with your Life Path Number.',
    },
  },
  'careful:friendly': {
    overall: 'neutral',
    note: {
      ta: 'பிறவி எண்ணுக்குக் கவனிக்க வேண்டியதாகவும், விதி எண்ணுக்கு நட்பாகவும் உள்ள கலவையான எண்.',
      en: 'Careful with your Birth Number, but friendly with your Life Path Number.',
    },
  },
  'neutral:neutral': {
    overall: 'neutral',
    note: {
      ta: 'பிறவி எண் மற்றும் விதி எண் ஆகிய இரண்டிற்கும் நடுநிலையான எண்.',
      en: 'Neutral with both your Birth Number and Life Path Number.',
    },
  },
  'neutral:careful': {
    overall: 'neutral',
    note: {
      ta: 'பிறவி எண்ணுக்கு நடுநிலையாகவும், விதி எண்ணுக்குக் கவனிக்க வேண்டியதாகவும் உள்ள எண்.',
      en: 'Neutral with your Birth Number and careful with your Life Path Number.',
    },
  },
  'careful:neutral': {
    overall: 'neutral',
    note: {
      ta: 'பிறவி எண்ணுக்குக் கவனிக்க வேண்டியதாகவும், விதி எண்ணுக்கு நடுநிலையாகவும் உள்ள எண்.',
      en: 'Careful with your Birth Number and neutral with your Life Path Number.',
    },
  },
  'careful:careful': {
    overall: 'careful',
    note: {
      ta: 'பிறவி எண் மற்றும் விதி எண் ஆகிய இரண்டிற்கும் கவனிக்க வேண்டிய எண்; விருப்பம் இருந்தால் நட்பான எண்ணைத் தேர்வு செய்யலாம்.',
      en: 'Careful with both your Birth Number and Life Path Number; consider a friendlier total if you have options.',
    },
  },
};

export function evaluateMatch(
  targetRoot: number,
  birth: BirthNumbers | null,
): MatchEvaluation | null {
  if (!birth || targetRoot < 1 || targetRoot > 9) return null;
  const vsBirth = matchSingle(birth.birthNumber, targetRoot);
  const vsLifePath = matchSingle(birth.lifePathNumber, targetRoot);
  const entry = MATCH_NOTES[`${vsBirth}:${vsLifePath}`];
  return {
    overall: entry.overall,
    vsBirth,
    vsLifePath,
    note: entry.note,
  };
}
