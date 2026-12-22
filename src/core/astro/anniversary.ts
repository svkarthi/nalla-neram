import { dayPanchang, pakshaOf, type DayPanchang, type Paksha, type Span } from './panchang';
import type { Place } from './sunrise';
import { addDays, daysBetween, daysInMonth, localInstant, sameDate, toLocal, weekdayOf, type CivilDate } from './time';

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
  /** All sunrise days overlapping this single continuous interval. */
  overlappingDates: CivilDate[];
};

const SAME_INTERVAL_TOLERANCE_MS = 2 * 60_000;

/** Compare actual elapsed time on local civil days, including short and long DST days. */
function longestCivilOverlap(startMs: number, endMs: number, place: Place): CivilDate {
  const first = toLocal(new Date(startMs), place).date;
  const last = toLocal(new Date(endMs), place).date;
  const spanDays = daysBetween(first, last);
  let best = first;
  let longest = 0;
  for (let i = 0; i <= spanDays; i++) {
    const date = addDays(first, i);
    const start = localInstant(date, 0, place).getTime();
    const end = localInstant(addDays(date, 1), 0, place).getTime();
    const overlap = Math.min(endMs, end) - Math.max(startMs, start);
    if (overlap > longest) {
      best = date;
      longest = overlap;
    }
  }
  return best;
}

function findSpanStart(spans: Span[], targetIdx: number, date: CivilDate, place: Place, kind: 'nakshatra' | 'tithi'): number | null {
  const hitPos = spans.findIndex((s) => s.index === targetIdx);
  if (hitPos > 0) return spans[hitPos - 1].end.getTime();
  const hitEnd = spans[hitPos]?.end.getTime() ?? 0;
  // Walk back up to 3 sunrise days to handle long (>24h) nakshatras or tithis cleanly.
  for (let back = 1; back <= 3; back++) {
    const prev = dayPanchang(addDays(date, -back), place);
    const prevSpans = kind === 'nakshatra' ? prev.nakshatra : prev.tithi;
    for (let i = prevSpans.length - 1; i >= 0; i--) {
      const s = prevSpans[i];
      if (s.index !== targetIdx && s.end.getTime() < hitEnd) {
        return s.end.getTime();
      }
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

  // Margazhi straddles New Year. Include the surrounding sunrise days so
  // the same interval is assigned to the same civil date in either search.
  const out: CivilDate[] = tamilMonth === 8 ? [addDays({ y: year, m: 1, d: 1 }, -1)] : [];
  for (const r of ranges) {
    let cur: CivilDate = { y: year, m: r.m1, d: Math.min(r.d1, daysInMonth(year, r.m1)) };
    const end: CivilDate = { y: year, m: r.m2, d: Math.min(r.d2, daysInMonth(year, r.m2)) };
    while (cur.y === year && (cur.m < end.m || (cur.m === end.m && cur.d <= end.d))) {
      out.push(cur);
      cur = addDays(cur, 1);
    }
  }
  if (tamilMonth === 8) out.push({ y: year + 1, m: 1, d: 1 });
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

function findAnniversaries(
  year: number,
  tamilMonth: number,
  kind: 'nakshatra' | 'tithi',
  index: number,
  place: Place,
): AnniversaryMatch[] {
  const matches: AnniversaryMatch[] = [];
  for (const sunriseDate of candidateDatesForTamilMonth(year, tamilMonth)) {
    const day = dayPanchang(sunriseDate, place);
    const spans = day[kind];
    const hit = spans.find((s) => s.index === index);
    if (!hit) continue;
    const endMs = hit.end.getTime();
    const previous = matches[matches.length - 1];
    if (previous && Math.abs(previous.window.end.getTime() - endMs) <= SAME_INTERVAL_TOLERANCE_MS) {
      previous.overlappingDates.push(sunriseDate);
      continue;
    }

    // Choose the civil day before filtering. A sunrise day can include the
    // following morning, even when it belongs to another Tamil month or year.
    const startMs = findSpanStart(spans, index, sunriseDate, place, kind);
    const date = startMs === null ? sunriseDate : longestCivilOverlap(startMs, endMs, place);
    if (date.y !== year) continue;
    const tamil = sameDate(date, sunriseDate) ? day.tamil : lookupTamilDate(date, place).tamil;
    if (tamil.month !== tamilMonth) continue;
    matches.push({ date, weekday: weekdayOf(date), tamil, window: hit, startMs, overlappingDates: [sunriseDate] });
  }
  return matches;
}

export function findStarAnniversaries(
  year: number,
  tamilMonth: number,
  nakshatra: number,
  place: Place,
): AnniversaryMatch[] {
  return findAnniversaries(year, tamilMonth, 'nakshatra', nakshatra, place);
}

export function findThithiAnniversaries(
  year: number,
  tamilMonth: number,
  paksha: Paksha,
  tithiInPaksha: number,
  place: Place,
): AnniversaryMatch[] {
  const index = (paksha === 'shukla' ? 0 : 15) + tithiInPaksha - 1;
  return findAnniversaries(year, tamilMonth, 'tithi', index, place);
}
