import {
  NUMBER_PROFILES,
  computeBirthNumbers,
  computeNameNumerology,
  computeNumberNumerology,
  computeVehicleNumerology,
  evaluateMatch,
  isValidBirthDate,
  matchSingle,
  reduceToSingle,
  type MatchLevel,
} from '../src/features/numerology/logic';
import en from '../src/features/numerology/i18n/en';
import ta from '../src/features/numerology/i18n/ta';

/** Independent 81-pair reference fixture (base 1–9 -> target 1–9) for regression checking. */
const EXPECTED_COMPAT_MATRIX: Record<number, Record<number, MatchLevel>> = {
  1: { 1: 'friendly', 2: 'friendly', 3: 'friendly', 4: 'neutral', 5: 'friendly', 6: 'careful', 7: 'neutral', 8: 'careful', 9: 'friendly' },
  2: { 1: 'friendly', 2: 'friendly', 3: 'friendly', 4: 'careful', 5: 'friendly', 6: 'neutral', 7: 'neutral', 8: 'neutral', 9: 'careful' },
  3: { 1: 'friendly', 2: 'friendly', 3: 'friendly', 4: 'careful', 5: 'neutral', 6: 'careful', 7: 'neutral', 8: 'neutral', 9: 'friendly' },
  4: { 1: 'friendly', 2: 'careful', 3: 'neutral', 4: 'neutral', 5: 'friendly', 6: 'friendly', 7: 'friendly', 8: 'friendly', 9: 'careful' },
  5: { 1: 'friendly', 2: 'friendly', 3: 'friendly', 4: 'neutral', 5: 'friendly', 6: 'friendly', 7: 'neutral', 8: 'friendly', 9: 'neutral' },
  6: { 1: 'careful', 2: 'neutral', 3: 'careful', 4: 'friendly', 5: 'friendly', 6: 'friendly', 7: 'neutral', 8: 'friendly', 9: 'friendly' },
  7: { 1: 'friendly', 2: 'friendly', 3: 'neutral', 4: 'friendly', 5: 'friendly', 6: 'friendly', 7: 'neutral', 8: 'neutral', 9: 'careful' },
  8: { 1: 'careful', 2: 'careful', 3: 'neutral', 4: 'friendly', 5: 'friendly', 6: 'friendly', 7: 'friendly', 8: 'careful', 9: 'careful' },
  9: { 1: 'friendly', 2: 'friendly', 3: 'friendly', 4: 'careful', 5: 'friendly', 6: 'friendly', 7: 'neutral', 8: 'careful', 9: 'friendly' },
};

describe('numerology logic', () => {
  it('reduces integers cleanly to single digits', () => {
    expect(reduceToSingle(0)).toBe(0);
    expect(reduceToSingle(5)).toBe(5);
    expect(reduceToSingle(10)).toBe(1);
    expect(reduceToSingle(29)).toBe(2);
    expect(reduceToSingle(999)).toBe(9);
  });

  it('computes Chaldean and Pythagorean name numerology accurately', () => {
    const ch = computeNameNumerology('Karthi', 'chaldean');
    expect(ch?.valid).toBe(true);
    expect(ch?.compound).toBe(15);
    expect(ch?.root).toBe(6);

    const py = computeNameNumerology('Karthi', 'pythagorean');
    expect(py?.valid).toBe(true);
    expect(py?.compound).toBe(31);
    expect(py?.root).toBe(4);
  });

  it('withholds name result on digits or non-Latin characters', () => {
    const withDigit = computeNameNumerology('A1', 'chaldean');
    expect(withDigit?.valid).toBe(false);
    expect(withDigit?.error).toBe('containsDigits');
    expect(withDigit?.root).toBe(0);

    const tamilOnly = computeNameNumerology('தமிழன்', 'chaldean');
    expect(tamilOnly?.valid).toBe(false);
    expect(tamilOnly?.error).toBe('containsNonLatin');

    const mixedScript = computeNameNumerology('A. K. தமிழன்', 'chaldean');
    expect(mixedScript?.valid).toBe(false);
    expect(mixedScript?.error).toBe('containsNonLatin');
    expect(mixedScript?.compound).toBe(0);
  });

  it('makes vehicle calculations independent of spacing, hyphens, and case', () => {
    for (const plate of ['TN091234', 'TN 09 1234', 'TN-09-1234']) {
      const res = computeVehicleNumerology(plate, 'chaldean');
      expect(res?.valid).toBe(true);
      expect(res?.lastDigits).toBe('1234');
      expect(res?.lastDigitsCompound).toBe(10);
      expect(res?.lastDigitsRoot).toBe(1);
      expect(res?.digitsOnly).toBe('091234');
      expect(res?.digitsOnlyCompound).toBe(19);
      expect(res?.digitsOnlyRoot).toBe(1);
      expect(res?.fullCompound).toBe(28);
      expect(res?.fullRoot).toBe(1);
    }

    for (const plate of ['TN 09 AB 1234', 'tn09ab1234']) {
      const res = computeVehicleNumerology(plate, 'chaldean');
      expect(res?.valid).toBe(true);
      expect(res?.lastDigits).toBe('1234');
      expect(res?.lastDigitsCompound).toBe(10);
      expect(res?.lastDigitsRoot).toBe(1);
      expect(res?.digitsOnly).toBe('091234');
      expect(res?.digitsOnlyCompound).toBe(19);
      expect(res?.digitsOnlyRoot).toBe(1);
      expect(res?.fullCompound).toBe(31);
      expect(res?.fullRoot).toBe(4);
    }

    const leadingZeros = computeVehicleNumerology('0009', 'chaldean');
    expect(leadingZeros?.valid).toBe(true);
    expect(leadingZeros?.lastDigits).toBe('0009');
    expect(leadingZeros?.lastDigitsRoot).toBe(9);
    expect(leadingZeros?.digitsOnly).toBe('0009');
    expect(leadingZeros?.fullRoot).toBe(9);
  });

  it('preserves short serial boundaries under both methods and rejects unsupported separators', () => {
    for (const sys of ['chaldean', 'pythagorean'] as const) {
      const s23 = computeVehicleNumerology('TN 01 23', sys);
      expect(s23?.valid).toBe(true);
      expect(s23?.lastDigits).toBe('23');
      expect(s23?.lastDigitsCompound).toBe(5);
      expect(s23?.lastDigitsRoot).toBe(5);
      expect(s23?.digitsOnly).toBe('0123');
      expect(s23?.digitsOnlyCompound).toBe(6);

      const s0023 = computeVehicleNumerology('TN 01 0023', sys);
      expect(s0023?.valid).toBe(true);
      expect(s0023?.lastDigits).toBe('0023');
      expect(s0023?.lastDigitsCompound).toBe(5);
      expect(s0023?.lastDigitsRoot).toBe(5);
      expect(s0023?.digitsOnly).toBe('010023');

      const s123 = computeVehicleNumerology('TN 01 123', sys);
      expect(s123?.valid).toBe(true);
      expect(s123?.lastDigits).toBe('123');
      expect(s123?.lastDigitsCompound).toBe(6);
      expect(s123?.lastDigitsRoot).toBe(6);
      expect(s123?.digitsOnly).toBe('01123');
      expect(s123?.digitsOnlyCompound).toBe(7);

      const s000 = computeVehicleNumerology('TN 01 000', sys);
      expect(s000?.valid).toBe(false);
      expect(s000?.error).toBe('zeroFinalDigits');
      expect(s000?.lastDigits).toBe('000');
      expect(s000?.lastDigitsRoot).toBe(0);
    }

    // Ambiguous compact & state-spaced joined plates without separator between RTO and serial
    for (const sys of ['chaldean', 'pythagorean'] as const) {
      for (const ambiguous of ['TN0123', 'TN01123', 'TN 01123', 'TN-01123', 'TN 01000', 'TN01000']) {
        const res = computeVehicleNumerology(ambiguous, sys);
        expect(res?.valid).toBe(false);
        expect(res?.error).toBe('ambiguousSerial');
      }
      for (const incomplete of ['TN 01', 'TN01', 'TN-01']) {
        const res = computeVehicleNumerology(incomplete, sys);
        expect(res?.valid).toBe(false);
        expect(res?.error).toBe('missingSerial');
      }
      // Standalone numeric serial stays valid
      const standalone = computeVehicleNumerology('0009', sys);
      expect(standalone?.valid).toBe(true);
      expect(standalone?.lastDigits).toBe('0009');
      expect(standalone?.lastDigitsRoot).toBe(9);

      // Overlong serials (> 4 digits) must not silently truncate leading digits
      for (const tooLong of ['TN 01 AB 12345', 'TN 01 12345', 'TN0912345', '12345']) {
        const res = computeVehicleNumerology(tooLong, sys);
        expect(res?.valid).toBe(false);
        expect(res?.error).toBe('serialTooLong');
      }

      // Split serial groups must not silently discard the earlier group
      for (const split of ['TN 01 12 34', 'TN 01 AB 12 34', 'TN 01 AB12 34', 'TN01AB12-34', 'TN 01 AB1234 5', '12 34']) {
        const res = computeVehicleNumerology(split, sys);
        expect(res?.valid).toBe(false);
        expect(res?.error).toBe('splitSerial');
      }
      const compactValid = computeVehicleNumerology('TN01AB1234', sys);
      expect(compactValid?.valid).toBe(true);
      expect(compactValid?.lastDigits).toBe('1234');
      expect(compactValid?.lastDigitsCompound).toBe(10);
      expect(compactValid?.lastDigitsRoot).toBe(1);

      // Correcting each back to a single 4-digit serial returns 10 -> 1
      for (const fixed of ['TN 01 AB 1234', 'TN 01 1234']) {
        const res = computeVehicleNumerology(fixed, sys);
        expect(res?.valid).toBe(true);
        expect(res?.lastDigits).toBe('1234');
        expect(res?.lastDigitsCompound).toBe(10);
        expect(res?.lastDigitsRoot).toBe(1);
      }
    }

    // Only spaces and hyphens are supported separators (aligned with UI message)
    expect(computeVehicleNumerology('TN.09/AB1234')?.error).toBe('unsupportedChars');
  });

  it('rejects invalid vehicle inputs without falling back to full plate', () => {
    expect(computeVehicleNumerology('ABC')?.error).toBe('noDigits');
    expect(computeVehicleNumerology('---')?.error).toBe('noDigits');
    expect(computeVehicleNumerology('TN 09 AB')?.error).toBe('endingInLetters');
    expect(computeVehicleNumerology('TN 09 @# 1234')?.error).toBe('unsupportedChars');

    const zeroFinal = computeVehicleNumerology('TN 09 AB 0000', 'chaldean');
    expect(zeroFinal?.valid).toBe(false);
    expect(zeroFinal?.error).toBe('zeroFinalDigits');
    expect(zeroFinal?.lastDigitsRoot).toBe(0);
  });

  it('computes Other numbers under both systems and rejects invalid / zero inputs', () => {
    const ch12S = computeNumberNumerology('12S', 'chaldean');
    expect(ch12S?.valid).toBe(true);
    expect(ch12S?.hasLetters).toBe(true);
    expect(ch12S?.compound).toBe(6);
    expect(ch12S?.root).toBe(6);

    const py12S = computeNumberNumerology('12S', 'pythagorean');
    expect(py12S?.valid).toBe(true);
    expect(py12S?.hasLetters).toBe(true);
    expect(py12S?.compound).toBe(4);
    expect(py12S?.root).toBe(4);

    for (const sys of ['chaldean', 'pythagorean'] as const) {
      const phone = computeNumberNumerology('9876543210', sys);
      expect(phone?.valid).toBe(true);
      expect(phone?.compound).toBe(45);
      expect(phone?.root).toBe(9);
    }

    expect(computeNumberNumerology('0000')?.error).toBe('zeroTotal');
    expect(computeNumberNumerology('12@34')?.error).toBe('unsupportedChars');
  });

  it('validates real calendar birth dates and enforces today upper bound', () => {
    const today = { day: 30, month: 12, year: 2026 };
    expect(isValidBirthDate(31, 12, 1939, today)).toBe(true);
    expect(isValidBirthDate(29, 2, 2000, today)).toBe(true);
    expect(isValidBirthDate(29, 2, 1900, today)).toBe(false);
    expect(isValidBirthDate(31, 4, 2000, today)).toBe(false);
    expect(isValidBirthDate(30, 12, 2026, today)).toBe(true);
    expect(isValidBirthDate(31, 12, 2026, today)).toBe(false);

    const aug14 = computeBirthNumbers(14, 8, 1995, today);
    expect(aug14).not.toBeNull();
    expect(aug14?.birthNumber).toBe(5);
    expect(aug14?.lifePathNumber).toBe(1);

    expect(computeBirthNumbers(31, 12, 2026, today)).toBeNull();
  });

  it('verifies all 81 ordered compatibility pairs, self-pairings, and asymmetries', () => {
    for (let base = 1; base <= 9; base += 1) {
      const profile = NUMBER_PROFILES[base];
      const all = [...profile.friendly, ...profile.neutral, ...profile.careful];
      expect(all).toHaveLength(9);
      expect(new Set(all)).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));

      for (let target = 1; target <= 9; target += 1) {
        expect(matchSingle(base, target)).toBe(EXPECTED_COMPAT_MATRIX[base][target]);
      }
    }

    // Explicit reviewed self-pairings and asymmetric pair checks
    expect(matchSingle(4, 4)).toBe('neutral');
    expect(matchSingle(9, 9)).toBe('friendly');
    expect(matchSingle(4, 1)).toBe('friendly');
    expect(matchSingle(1, 4)).toBe('neutral');
  });

  it('verifies all 9 combinations of birth and life-path match verdicts', () => {
    const cases: Array<{
      birth: number;
      lifePath: number;
      target: number;
      expectedBirth: MatchLevel;
      expectedLife: MatchLevel;
      expectedOverall: MatchLevel;
      enSnippet: string;
    }> = [
      { birth: 1, lifePath: 1, target: 5, expectedBirth: 'friendly', expectedLife: 'friendly', expectedOverall: 'friendly', enSnippet: 'both your Birth Number and Life Path' },
      { birth: 1, lifePath: 1, target: 4, expectedBirth: 'neutral', expectedLife: 'neutral', expectedOverall: 'neutral', enSnippet: 'Neutral with both' },
      { birth: 1, lifePath: 1, target: 8, expectedBirth: 'careful', expectedLife: 'careful', expectedOverall: 'careful', enSnippet: 'Careful with both' },
      { birth: 1, lifePath: 2, target: 6, expectedBirth: 'careful', expectedLife: 'neutral', expectedOverall: 'neutral', enSnippet: 'Careful with your Birth Number and neutral' },
      { birth: 2, lifePath: 1, target: 6, expectedBirth: 'neutral', expectedLife: 'careful', expectedOverall: 'neutral', enSnippet: 'Neutral with your Birth Number and careful' },
      { birth: 1, lifePath: 4, target: 1, expectedBirth: 'friendly', expectedLife: 'friendly', expectedOverall: 'friendly', enSnippet: 'Friendly with both' },
      { birth: 4, lifePath: 1, target: 4, expectedBirth: 'neutral', expectedLife: 'neutral', expectedOverall: 'neutral', enSnippet: 'Neutral with both' },
      { birth: 5, lifePath: 1, target: 4, expectedBirth: 'neutral', expectedLife: 'neutral', expectedOverall: 'neutral', enSnippet: 'Neutral with both' },
      { birth: 1, lifePath: 5, target: 9, expectedBirth: 'friendly', expectedLife: 'neutral', expectedOverall: 'friendly', enSnippet: 'Friendly with your Birth Number and neutral' },
      { birth: 5, lifePath: 1, target: 9, expectedBirth: 'neutral', expectedLife: 'friendly', expectedOverall: 'friendly', enSnippet: 'Neutral with your Birth Number and friendly' },
      { birth: 5, lifePath: 1, target: 8, expectedBirth: 'friendly', expectedLife: 'careful', expectedOverall: 'neutral', enSnippet: 'Friendly with your Birth Number, but careful' },
      { birth: 1, lifePath: 5, target: 8, expectedBirth: 'careful', expectedLife: 'friendly', expectedOverall: 'neutral', enSnippet: 'Careful with your Birth Number, but friendly' },
    ];

    for (const c of cases) {
      const res = evaluateMatch(c.target, {
        day: 1,
        month: 1,
        year: 1990,
        birthNumber: c.birth,
        lifePathNumber: c.lifePath,
      });
      expect(res?.vsBirth).toBe(c.expectedBirth);
      expect(res?.vsLifePath).toBe(c.expectedLife);
      expect(res?.overall).toBe(c.expectedOverall);
      expect(res?.note.en).toContain(c.enSnippet);
    }
  });

  it('keeps Tamil and English i18n keys strictly aligned', () => {
    expect(Object.keys(ta).sort()).toEqual(Object.keys(en).sort());
  });
});
