import { placeById } from '../src/core/astro/places';
import { addDays, formatClock, localInstant, weekdayOf } from '../src/core/astro/time';
import { dayPart } from '../src/core/astro/dayparts';
import { sunTimes } from '../src/core/astro/sunrise';
import { judgeDay, judgeMonthDays, monthDays } from '../src/features/nalla-naal/logic';
import { PURPOSE_BY_ID } from '../src/features/nalla-naal/data/purposes';
import { daySummary } from '../src/core/astro/panchang';
import { hasClearMoonPosition, personalChecks, weddingDay } from '../src/features/porutham/muhurtham';
import { eclipsePeaks, houseChecks } from '../src/features/porutham/planets';

const place = placeById('chennai');
const bride = { nakshatra: 1, rashi: 0 };
const groom = { nakshatra: 18, rashi: 8 };
const date = { y: 2027, m: 2, d: 1 };

it('counts stars and signs inclusively across the zodiac boundary', () => {
  expect(personalChecks({ nakshatra: 26, rashi: 11 }, 0, 0, 0)).toMatchObject({ tara: 2, chandra: 2 });
  expect(personalChecks(bride, 3, 7, 0).avoid).toEqual(['tara', 'chandrashtama']);
  expect(personalChecks({ ...groom, lagna: 10 }, 19, 8, 5).avoid).toEqual(['ashtama']);
  expect(personalChecks(groom, 19, 8, 5).avoid).toEqual([]);
});

it('checks occupied whole-sign houses, including the Moon and nodes', () => {
  expect(houseChecks([0, 1, 2, 3, 4, 5, 7, 1], 6, 0)).toMatchObject({ seventh: true, eighth: true });
});

it('excludes the local date of an eclipse peak', () => {
  const day = { y: 2024, m: 4, d: 8 };
  const venue = placeById('sanjose');
  const peaks = eclipsePeaks(localInstant(day, 0, venue), localInstant(addDays(day, 1), 0, venue));
  expect(peaks).toHaveLength(1);
  expect(weddingDay(day, venue, { bride, groom }, peaks).windows.every(w => w.avoid.includes('eclipse'))).toBe(true);
});

it('merges equivalent slices before rounding the displayed times', () => {
  const result = weddingDay({ y: 2027, m: 2, d: 25 }, place, null, []);
  const goodRanges = result.windows.filter(window => window.status === 'good').map(window => [
    formatClock(new Date(window.from), place),
    formatClock(new Date(window.until), place),
  ]);
  expect(goodRanges).toContainEqual(['7:56 AM', '9:10 AM']);
});

it.each([6, 12])('returns an empty result when the venue has no real sunrise or sunset in month %i', month => {
  const polar = { ...place, lat: 69.65, lon: 18.96, timeZone: 'Europe/Oslo', utcOffsetMin: 60 };
  const date = { y: 2027, m: month, d: 21 };
  expect(weddingDay(date, polar, null, [])).toEqual({ date, windows: [], best: null });
});

it('never offsets a veto from one partner or includes a blocked period', () => {
  const peaks = eclipsePeaks(localInstant(date, 0, place), localInstant(addDays(date, 90), 0, place));
  let passed = 0;
  let vetoes = 0;
  for (let i = 0; i < 90; i++) {
    const day = addDays(date, i);
    const { sunrise, sunset } = sunTimes(day, place);
    const result = weddingDay(day, place, { bride, groom }, peaks);
    expect(result.best).toBeDefined();
    for (const w of result.windows) {
      if (w.bride?.avoid.length || w.groom?.avoid.length) {
        vetoes++;
        expect(w.status).toBe('avoid');
      }
      if (w.status === 'avoid') continue;
      passed++;
      expect(w.from).toBeGreaterThanOrEqual(+sunrise);
      expect(w.until).toBeLessThanOrEqual(+sunset);
      for (const kind of ['rahu', 'kuligai', 'yama'] as const) {
        const block = dayPart(kind, weekdayOf(day), sunrise, sunset);
        expect(w.until <= block.start || w.from >= block.end).toBe(true);
      }
    }
  }
  expect(vetoes).toBeGreaterThan(0);
  expect(passed).toBeGreaterThan(0);
});

it('keeps the Marriage calendar aligned with public windows even with a saved profile', () => {
  const days = monthDays(2027, 2, place);
  const peaks = eclipsePeaks(localInstant(date, 0, place), localInstant(addDays(date, 28), 0, place));
  const windows = days.map(day => weddingDay(day.panchang.date, place, null, peaks));
  const calendar = judgeMonthDays(days, PURPOSE_BY_ID.marriage, { birthNakshatra: 1, birthRashi: 0 }, windows);
  expect(new Set(windows.map(w => w.best?.status))).toEqual(new Set(['good', 'caution', 'avoid']));
  calendar.forEach((day, i) => {
    expect(day.wedding).toBe(windows[i]);
    expect(day.score >= 60).toBe(windows[i].best?.status === 'good');
    expect(day.grade === 'fair').toBe(windows[i].best?.status === 'caution');
    expect(day.grade === 'poor').toBe(windows[i].best?.status === 'avoid');
  });
  const feb8 = judgeDay(daySummary({ ...date, d: 8 }, place), PURPOSE_BY_ID.marriage,
    { birthNakshatra: null, birthRashi: null });
  expect(feb8.grade).toBe('poor');
  expect(feb8.wedding?.windows.every(w => w.avoid.includes('yoga'))).toBe(true);
});

it('recognises unavoidable personal cautions without weakening vetoes', () => {
  expect(hasClearMoonPosition({ bride, groom })).toBe(false);
  const split = { nakshatra: 6, rashi: 2 };
  expect(hasClearMoonPosition({ bride: split, groom: bride })).toBe(true);
  const day = { y: 2027, m: 1, d: 20 };
  const status = (rashi: number) => weddingDay(day, place, { bride: { ...split, rashi }, groom: bride }, []).best?.status;
  expect(status(2)).toBe('good');
  expect(status(3)).toBe('caution');
});
