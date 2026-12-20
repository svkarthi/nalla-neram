import { placeById } from '../src/core/astro/places';
import { sunTimes } from '../src/core/astro/sunrise';
import { birthStarTradition } from '../src/features/birth-star/tradition';
import { evaluatePorutham, findMatchingStars, rashisForNakshatra } from '../src/features/porutham/logic';
import { resolveBirth, birthInstants } from '../src/features/birth-star/logic';
import reference from './fixtures/feedback-references.json';
import { tamilDate } from '../src/core/astro/panchang';
import { addDays, formatClock } from '../src/core/astro/time';
import { measureRoomSide, upcomingVastuDays, vastuDays } from '../src/features/vastu/utils/tradition';

test('matching-star lookup preserves the bride and groom order for every Rasi variant', () => {
  for (let nakshatra = 0; nakshatra < 27; nakshatra++) {
    for (const rashi of rashisForNakshatra(nakshatra)) {
      for (const person of ['bride', 'groom'] as const) {
        const candidates = findMatchingStars(person, nakshatra, rashi);
        expect(new Set(candidates.map(candidate => candidate.star)).size).toBe(27);
        expect(candidates).toHaveLength(36);
        for (const { star, sign, result } of candidates) {
          expect(rashisForNakshatra(star)).toContain(sign);
          expect(result).toEqual(person === 'bride'
            ? evaluatePorutham(nakshatra, rashi, star, sign)
            : evaluatePorutham(star, sign, nakshatra, rashi));
        }
      }
    }
  }
});

test('all 108 naming sounds and 27 birth-star profiles are available in both languages', () => {
  for (let nakshatra = 0; nakshatra < 27; nakshatra++) {
    const { syllables, swatch, ...details } = birthStarTradition(nakshatra);
    expect(syllables).toHaveLength(4);
    expect(swatch).toMatch(/^#[0-9A-F]{6}$/);
    for (const item of [...syllables, ...Object.values(details)]) {
      expect(item.ta.trim()).toBeTruthy();
      expect(item.en.trim()).toBeTruthy();
    }
  }
  expect(birthStarTradition(1).syllables[3]).toEqual({ ta: 'லோ', en: 'Lo' });
});

test('Manaiyadi checks exact lengths and keeps fractional sizes unmapped', () => {
  expect(measureRoomSide('6', '0')?.status).toBe('favourable');
  expect(measureRoomSide('7', '')).toMatchObject({ status: 'unfavourable', alternatives: [6, 8] });
  expect(measureRoomSide('7', '11')).toEqual({ status: 'unmapped', alternatives: [6, 8] });
  expect(measureRoomSide('7', '12')).toBeNull();
  expect(measureRoomSide('-7', '0')).toBeNull();
  expect(measureRoomSide('101', '0')?.status).toBe('unmapped');
});

test('Vastu calendar applies the eight Tamil days and the ritual offset to local sunrises', () => {
  for (const city of ['chennai', 'london']) {
    const place = placeById(city);
    const entries = vastuDays(2027, place);
    expect(entries.map(entry => [entry.tamil.month, entry.tamil.day])).toEqual([
      [9, 12], [10, 22], [0, 10], [1, 21], [3, 11], [4, 6], [6, 11], [7, 8],
    ]);
    expect(entries.map(entry => Math.round((+entry.waking - +sunTimes(entry.date, place).sunrise) / 60000)))
      .toEqual([192, 192, 120, 192, 48, 504, 48, 240]);
    expect(entries.every(entry => +entry.end - +entry.pooja === 36 * 60000)).toBe(true);
    if (city === 'chennai') {
      expect(entries.map(({ date }) => [date.m, date.d])).toEqual([
        [1, 26], [3, 6], [4, 23], [6, 4], [7, 27], [8, 22], [10, 28], [11, 24],
      ]);
    }
  }
});

test('Dina counts 27 only for the same Rasi and retains 9 and 18', () => {
  const dina = (n: number, r: number, m: number, s: number) =>
    evaluatePorutham(n, r, m, s).items.find(item => item.id === 'dina')?.status;
  expect(dina(2, 0, 1, 0)).toBe('good');
  expect(dina(2, 1, 1, 0)).toBe('bad');
  expect(dina(0, 0, 26, 11)).toBe('bad');
  expect(dina(0, 0, 8, 3)).toBe('good');
  expect(dina(0, 0, 17, 7)).toBe('good');
});

test('Lahiri birth boundary matches Swiss Ephemeris in Chennai on 9 January 1995', () => {
  const place = placeById('chennai');
  const sounds = [539, 540, 541].map(minutes => {
    const result = resolveBirth({ y: 1995, m: 1, d: 9 }, minutes, place);
    expect(result.nearBoundary).toBe(true);
    const { nakshatra, pada, rashi } = result.chart!;
    return [nakshatra, pada, rashi, birthStarTradition(nakshatra).syllables[pada - 1].ta];
  });
  expect(sounds).toEqual([[26, 4, 11, 'சீ'], [26, 4, 11, 'சீ'], [0, 1, 0, 'சு']]);
});

test('requires an explicit choice on repeated clocks and rejects skipped times', () => {
  const london = placeById('london');
  expect(resolveBirth({ y: 2020, m: 3, d: 29 }, 90, london)).toMatchObject({ problem: 'skipped', chart: null });
  const date = { y: 2020, m: 10, d: 25 };
  expect(birthInstants(date, 90, london).map(t => t.toISOString())).toEqual([
    '2020-10-25T00:30:00.000Z', '2020-10-25T01:30:00.000Z',
  ]);
  expect(resolveBirth(date, 90, london)).toMatchObject({ problem: 'repeated', chart: null });
  for (const occurrence of ['first', 'second'] as const) expect(resolveBirth(date, 90, london, occurrence).chart).toBeTruthy();
});

test('fixed Vastu times and local sunrise times remain distinct, and ended windows drop out', () => {
  const place = placeById('chennai');
  const [fixed] = vastuDays(2027, place, 'fixed');
  const local = vastuDays(2027, place);
  expect(formatClock(fixed.waking, place)).toBe('9:12 AM');
  expect(formatClock(local[0].waking, place)).toBe('9:47 AM');
  expect(upcomingVastuDays(local, local[0].pooja)[0]).toBe(local[0]);
  expect(upcomingVastuDays(local, local[0].end)[0]).toBe(local[1]);
});

test('reproduces the external Porutham comparison for 729 pairs and 1296 Rasi variants', () => {
  const counts = { first: 0, alternate: 0, different: 0 };
  let variants = 0;
  expect(reference.scores).toHaveLength(27);
  reference.scores.forEach((row, groom) => {
    expect(row).toHaveLength(27);
    row.forEach((expected, bride) => {
      const scores = rashisForNakshatra(bride).flatMap(a => rashisForNakshatra(groom)
        .map(b => evaluatePorutham(bride, a, groom, b).score));
      variants += scores.length;
      counts[scores[0] === expected ? 'first' : scores.includes(expected) ? 'alternate' : 'different']++;
    });
  });
  expect(variants).toBe(1296);
  expect(counts).toEqual({ first: 253, alternate: 83, different: 393 });
});

test('matches every Tamil Pada and uses a consistent reading for each written sound', () => {
  const seen = new Map<string, string>();
  for (let star = 0; star < 27; star++) {
    const sounds = birthStarTradition(star).syllables;
    expect(sounds.map(sound => sound.ta)).toEqual(reference.names[star]);
    expect(sounds.map(sound => sound.en).join(' ')).toBe(reference.roman[star]);
    for (const { ta, en } of sounds) {
      if (seen.has(ta)) expect(en).toBe(seen.get(ta));
      seen.set(ta, en);
    }
  }
});

test('matches consensus favourable and mixed Manaiyadi entries (6–100 ft)', () => {
  const feet = Array.from({ length: 95 }, (_, i) => i + 6);
  const favourable = feet.filter((n) => measureRoomSide(String(n), '')?.status === 'favourable');
  const mixed = feet.filter((n) => measureRoomSide(String(n), '')?.status === 'mixed');
  expect(favourable).toEqual([
    6, 8, 10, 11, 16, 17, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 35, 36, 37, 39,
    41, 42, 45, 50, 52, 54, 56, 60, 64, 66, 68, 70, 71, 72, 73, 74, 75, 77, 79, 80,
    84, 85, 87, 88, 89, 90, 91, 92, 95, 97, 98, 99, 100,
  ]);
  expect(mixed).toEqual([26, 59, 93, 94]);
});

test.each(Object.entries(reference.calendar))('checks all 2027 month boundaries and Vastu days in %s', (city, [starts, rituals]) => {
  const place = placeById(city);
  const observed = [];
  for (let date = { y: 2027, m: 1, d: 1 }; date.y === 2027; date = addDays(date, 1)) {
    const tamil = tamilDate(date, place);
    if (tamil.day === 1) observed.push([date.m, date.d, tamil.month]);
  }
  expect(observed).toEqual(starts);
  expect(vastuDays(2027, place).map(({ date }) => [date.m, date.d])).toEqual(rituals);
});
