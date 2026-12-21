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
  /** Primary civil date for this interval (the day with longest overlap inside the interval). */
  date: CivilDate;
  weekday: number;
  tamil: TamilSolarDate;
  window: Span;
  /** Exact start instant of this nakshatra/tithi interval (null if unavailable). */
  startMs: number | null;
  /** All Tamil-month sunrise days overlapping this single continuous interval. */
  overlappingDates: CivilDate[];
};

const SAME_INTERVAL_TOLERANCE_MS = 2 * 60_000;

function mergeOverlappingMatches(
  raw: { date: CivilDate; weekday: number; tamil: TamilSolarDate; window: Span; startMs: number | null; sunriseMs: number; nextSunriseMs: number }[],
): AnniversaryMatch[] {
  const groups: typeof raw[] = [];
  for (const item of raw) {
    const existing = groups.find(
      (g) => Math.abs(g[0].window.end.getTime() - item.window.end.getTime()) <= SAME_INTERVAL_TOLERANCE_MS,
    );
    if (existing) existing.push(item);
    else groups.push([item]);
  }
  return groups.map((group) => {
    const startMs = group.reduce<number | null>(
      (acc, g) => (g.startMs !== null && (acc === null || g.startMs < acc) ? g.startMs : acc),
      null,
    );
    const best = group.reduce((winner, cur) => {
      const overlap = (g: (typeof group)[number]) => {
        const s = Math.max(g.sunriseMs, startMs ?? g.sunriseMs);
        const e = Math.min(g.nextSunriseMs, g.window.end.getTime());
        return Math.max(0, e - s);
      };
      return overlap(cur) > overlap(winner) ? cur : winner;
    }, group[0]);
    return {
      date: best.date,
      weekday: best.weekday,
      tamil: best.tamil,
      window: best.window,
      startMs,
      overlappingDates: group.map((g) => g.date),
    };
  });
}

function findSpanStart(spans: Span[], targetIdx: number, date: CivilDate, place: Place, kind: 'nakshatra' | 'tithi'): number | null {
  const hitPos = spans.findIndex((s) => s.index === targetIdx);
  if (hitPos > 0) return spans[hitPos - 1].end.getTime();
  // Otherwise look back at the preceding sunrise day to get the exact transition start.
  const prev = dayPanchang(addDays(date, -1), place);
  const prevSpans = kind === 'nakshatra' ? prev.nakshatra : prev.tithi;
  const hitEnd = spans[hitPos]?.end.getTime() ?? 0;
  for (let i = prevSpans.length - 1; i >= 0; i--) {
    const s = prevSpans[i];
    if (s.index !== targetIdx && s.end.getTime() < hitEnd) {
      return s.end.getTime();
    }
  }
  return null;
}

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
  const raw: Parameters<typeof mergeOverlappingMatches>[0] = [];
  for (const date of candidateDatesForTamilMonth(year, tamilMonth)) {
    const p = dayPanchang(date, place);
    if (p.tamil.month !== tamilMonth) continue;
    const hit = p.nakshatra.find((s) => s.index === nakshatra);
    if (hit) {
      raw.push({
        date,
        weekday: weekdayOf(date),
        tamil: p.tamil,
        window: hit,
        startMs: findSpanStart(p.nakshatra, nakshatra, date, place, 'nakshatra'),
        sunriseMs: p.sunrise.getTime(),
        nextSunriseMs: p.nextSunrise.getTime(),
      });
    }
  }
  return mergeOverlappingMatches(raw);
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
  const raw: Parameters<typeof mergeOverlappingMatches>[0] = [];
  for (const date of candidateDatesForTamilMonth(year, tamilMonth)) {
    const p = dayPanchang(date, place);
    if (p.tamil.month !== tamilMonth) continue;
    const hit = p.tithi.find((s) => s.index === targetIndex);
    if (hit) {
      raw.push({
        date,
        weekday: weekdayOf(date),
        tamil: p.tamil,
        window: hit,
        startMs: findSpanStart(p.tithi, targetIndex, date, place, 'tithi'),
        sunriseMs: p.sunrise.getTime(),
        nextSunriseMs: p.nextSunrise.getTime(),
      });
    }
  }
  return mergeOverlappingMatches(raw);
}
