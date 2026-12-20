import { dayPanchang, pakshaOf, type DayPanchang, type Paksha, type Span } from './panchang';
import type { Place } from './sunrise';
import { addDays, daysInMonth, weekdayOf, type CivilDate } from './time';

export type TamilSolarDate = DayPanchang['tamil'];

export type TamilDateLookup = {
  date: CivilDate;
  weekday: number;
  tamil: TamilSolarDate;
  tithi: Span;
  paksha: Paksha;
  tithiInPaksha: number; // 1..15
  nakshatra: Span;
};

export type AnniversaryMatch = {
  date: CivilDate;
  weekday: number;
  tamil: TamilSolarDate;
  window: Span;
};

/**
 * Candidate Gregorian month/day ranges guaranteed to cover each Tamil solar month (0=Chithirai..11=Panguni).
 * Scanning only these ~36 days keeps lookups instant (<15ms) while remaining astronomically exact.
 */
function candidateDatesForTamilMonth(year: number, tamilMonth: number): CivilDate[] {
  const ranges: { m1: number; d1: number; m2: number; d2: number }[] =
    tamilMonth === 8
      ? [
          { m1: 1, d1: 1, m2: 1, d2: 18 },
          { m1: 12, d1: 13, m2: 12, d2: 31 },
        ]
      : [
          [
            { m1: 4, d1: 12, m2: 5, d2: 18 }, // 0 Chithirai
            { m1: 5, d1: 12, m2: 6, d2: 18 }, // 1 Vaikasi
            { m1: 6, d1: 12, m2: 7, d2: 19 }, // 2 Aani
            { m1: 7, d1: 14, m2: 8, d2: 20 }, // 3 Aadi
            { m1: 8, d1: 14, m2: 9, d2: 20 }, // 4 Aavani
            { m1: 9, d1: 14, m2: 10, d2: 20 }, // 5 Purattasi
            { m1: 10, d1: 14, m2: 11, d2: 19 }, // 6 Aippasi
            { m1: 11, d1: 13, m2: 12, d2: 19 }, // 7 Karthigai
            { m1: 12, d1: 13, m2: 12, d2: 31 }, // 8 handled above
            { m1: 1, d1: 12, m2: 2, d2: 16 }, // 9 Thai
            { m1: 2, d1: 10, m2: 3, d2: 18 }, // 10 Maasi
            { m1: 3, d1: 12, m2: 4, d2: 17 }, // 11 Panguni
          ][tamilMonth],
        ];

  const out: CivilDate[] = [];
  for (const r of ranges) {
    let cur: CivilDate = { y: year, m: r.m1, d: Math.min(r.d1, daysInMonth(year, r.m1)) };
    const end: CivilDate = { y: year, m: r.m2, d: Math.min(r.d2, daysInMonth(year, r.m2)) };
    while (cur.y === year && (cur.m < end.m || (cur.m === end.m && cur.d <= end.d))) {
      out.push(cur);
      cur = addDays(cur, 1);
    }
  }
  return out;
}

/** Converts any Gregorian date to its Tamil solar date, Paksha, Thithi, and Nakshatra. */
export function lookupTamilDate(date: CivilDate, place: Place): TamilDateLookup {
  const p = dayPanchang(date, place);
  const tithi = p.tithi[0];
  const nakshatra = p.nakshatra[0];
  return {
    date,
    weekday: weekdayOf(date),
    tamil: p.tamil,
    tithi,
    paksha: pakshaOf(tithi.index),
    tithiInPaksha: (tithi.index % 15) + 1,
    nakshatra,
  };
}

/** Finds every date in Gregorian `year` where Tamil month is `tamilMonth` and `nakshatra` occurs. */
export function findStarAnniversaries(
  year: number,
  tamilMonth: number,
  nakshatra: number,
  place: Place,
): AnniversaryMatch[] {
  const matches: AnniversaryMatch[] = [];
  for (const date of candidateDatesForTamilMonth(year, tamilMonth)) {
    const p = dayPanchang(date, place);
    if (p.tamil.month !== tamilMonth) continue;
    const hit = p.nakshatra.find((s) => s.index === nakshatra);
    if (hit) {
      matches.push({ date, weekday: weekdayOf(date), tamil: p.tamil, window: hit });
    }
  }
  return matches;
}

/**
 * Finds every date in Gregorian `year` where Tamil month is `tamilMonth`,
 * `paksha` matches (`shukla` / `krishna`), and tithi number (`1..15`) occurs.
 */
export function findThithiAnniversaries(
  year: number,
  tamilMonth: number,
  paksha: Paksha,
  tithiInPaksha: number,
  place: Place,
): AnniversaryMatch[] {
  const targetIndex = paksha === 'shukla' ? tithiInPaksha - 1 : 15 + (tithiInPaksha - 1);
  const matches: AnniversaryMatch[] = [];
  for (const date of candidateDatesForTamilMonth(year, tamilMonth)) {
    const p = dayPanchang(date, place);
    if (p.tamil.month !== tamilMonth) continue;
    const hit = p.tithi.find((s) => s.index === targetIndex);
    if (hit) {
      matches.push({ date, weekday: weekdayOf(date), tamil: p.tamil, window: hit });
    }
  }
  return matches;
}
