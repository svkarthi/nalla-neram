import {
  abhijit,
  brahmaMuhurtham,
  dayPart,
  goodHoraWindows,
  gowriNallaNeram,
  horas,
  thirukanithaGowriNallaNeram,
  thirukanithaNallaNeram,
  traditionalNallaNeram,
  type CalendarWindow,
  type Hora,
} from '@core/astro/dayparts';
import { sulamFor, thiyajyamWindows, type Direction, type Thiyajyam } from '@core/astro/dayExtras';
import { mergeIntervals, subtractIntervals, type Interval } from '@core/astro/intervals';
import { dayPanchang, lagnaSpans, moonRashiSpans, type DayPanchang, type DaySummary, type Span } from '@core/astro/panchang';
import type { Place } from '@core/astro/sunrise';
import { specialDays, type SpecialDay } from '@core/astro/specialDays';
import { addDays, civilToUtcMidnight, localInstant, offsetAt, weekdayOf, type CivilDate } from '@core/astro/time';

const MIN_WINDOW_MS = 15 * 60_000;

/** `sun`: eighths of the real sunrise-sunset day. `fixed`: eighths of 6:00-18:00, as printed calendars list them. */
export type DayPartBasis = 'sun' | 'fixed';

export type NallaNeramDay = {
  weekday: number;
  panchang: DayPanchang;
  rahu: Interval;
  yama: Interval;
  kuligai: Interval;
  abhijit: Interval | null;
  /** Sacred pre-dawn Brahma Muhurtham (96 to 48 minutes before sunrise). */
  brahmaMuhurtham: Interval;
  horas: Hora[];
  /** Observance days such as Pournami, Pradosham, Karthigai. */
  specials: SpecialDay[];
  /** Direction to avoid and the remedy offering (both are the same direction's). */
  sulam: { direction: Direction; remedy: Direction };
  /** Rising sign through the day, from sunrise; index 0 = Mesha. */
  lagna: Span[];
  /** Moon's rashi through the day. Janma rashi `(r + 5) % 12` has Chandrashtamam while the Moon is in `r`. */
  moonRashi: Span[];
  thiyajyam: Thiyajyam[];
  basis: DayPartBasis;
  /** Traditional Tamil calendar Nalla Neram (Morning & Evening). */
  calendarNallaNeram: CalendarWindow;
  /** Traditional Tamil calendar Gowri Nalla Neram (Morning & Evening). */
  gowriNallaNeram: CalendarWindow;
  /** Morning Subha Muhurtha Neram windows (sunrise to noon, excluding Rahu/Yama/Kuligai/Thiyajyam). */
  muhurthaWindows: Interval[];
  /** Good-hora windows with Rahu Kalam, Yamagandam and Kuligai removed. */
  goodWindows: Interval[];
};

/** Shared timings for the full day, countdown and lightweight notification planner. */
export function dailyTimings({ date, place, sunrise, sunset }: DaySummary, basis: DayPartBasis) {
  const weekday = weekdayOf(date);
  const midnight = civilToUtcMidnight(date);
  const offset = offsetAt(localInstant(date, 720, place), place);
  const partStart = basis === 'fixed' ? new Date(midnight + (360 - offset) * 60_000) : sunrise;
  const partEnd = basis === 'fixed' ? new Date(midnight + (1080 - offset) * 60_000) : sunset;
  const rahu = dayPart('rahu', weekday, partStart, partEnd);
  const yama = dayPart('yama', weekday, partStart, partEnd);
  const kuligai = dayPart('kuligai', weekday, partStart, partEnd);
  const calendarNallaNeram =
    basis === 'fixed'
      ? traditionalNallaNeram(date, weekday, offset)
      : thirukanithaNallaNeram(weekday, sunrise, sunset);
  const gowri =
    basis === 'fixed'
      ? gowriNallaNeram(date, weekday, offset)
      : thirukanithaGowriNallaNeram(weekday, sunrise, sunset);
  return { weekday, rahu, yama, kuligai, calendarNallaNeram, gowri, localNoon: midnight + (720 - offset) * 60_000 };
}

export function nallaNeramDay(date: CivilDate, place: Place, basis: DayPartBasis = 'sun'): NallaNeramDay {
  const panchang = dayPanchang(date, place);
  const { sunrise, sunset, nextSunrise } = panchang;
  const { weekday, rahu, yama, kuligai, calendarNallaNeram, gowri, localNoon } = dailyTimings(panchang, basis);
  const list = horas(weekday, sunrise, sunset, nextSunrise);
  const thiyajyam = thiyajyamWindows(panchang.nakshatra, sunrise, nextSunrise);
  const goodWindows = subtractIntervals(goodHoraWindows(list), [rahu, yama, kuligai]).filter(
    (w) => w.end - w.start >= MIN_WINDOW_MS,
  );
  // Morning muhurtham candidates: traditional morning Nalla Neram + morning Gowri Nalla Neram
  // clipped to [sunrise, local noon], minus Rahu/Yama/Kuligai/Thiyajyam.
  const morningCandidates = [calendarNallaNeram.morning, gowri.morning]
    .filter((w): w is Interval => w !== null)
    .map((w) => ({ start: Math.max(w.start, sunrise.getTime()), end: Math.min(w.end, localNoon) }))
    .filter((w) => w.end > w.start);
  const muhurthaWindows = subtractIntervals(mergeIntervals(morningCandidates), [rahu, yama, kuligai, ...thiyajyam]).filter(
    (w) => w.end - w.start >= 30 * 60_000,
  );
  return {
    weekday,
    panchang,
    rahu,
    yama,
    kuligai,
    abhijit: abhijit(weekday, sunrise, sunset),
    brahmaMuhurtham: brahmaMuhurtham(sunrise),
    horas: list,
    specials: specialDays(panchang),
    sulam: sulamFor(weekday),
    lagna: lagnaSpans(place, sunrise, nextSunrise),
    moonRashi: moonRashiSpans(sunrise, nextSunrise),
    thiyajyam,
    basis,
    calendarNallaNeram,
    gowriNallaNeram: gowri,
    muhurthaWindows,
    goodWindows,
  };
}

export type NowStatus =
  | { kind: 'rahu' | 'yama' | 'kuligai'; until: number }
  | { kind: 'good'; until: number; source: 'nallaNeram' }
  | { kind: 'neutral' };

/**
 * F3: Primary moment status strictly using avoid-period priority and the displayed
 * Nalla Neram slots (`morning`/`evening`). Favourable Horai is returned separately
 * by `activeGoodHora()` so Home, Nalla Neram, timeline, shares, and widgets never disagree.
 */
export function statusAt(day: NallaNeramDay, now: number): NowStatus | null {
  const { sunrise, nextSunrise, date, place } = day.panchang;
  const dayStart =
    day.basis === 'fixed' ? localInstant(date, 360, place).getTime() : sunrise.getTime();
  const dayEnd =
    day.basis === 'fixed' ? localInstant(addDays(date, 1), 360, place).getTime() : nextSunrise.getTime();
  if (now < dayStart || now >= dayEnd) return null;
  for (const kind of ['rahu', 'yama', 'kuligai'] as const) {
    const part = day[kind];
    if (now >= part.start && now < part.end) return { kind, until: part.end };
  }
  const slot = [day.calendarNallaNeram.morning, day.calendarNallaNeram.evening].find(
    (w) => w && now >= w.start && now < w.end,
  );
  return slot ? { kind: 'good', until: slot.end, source: 'nallaNeram' } : { kind: 'neutral' };
}

/**
 * F3: Returns the active favourable Horai (outside Rahu/Yama/Kuligai) separately from Nalla Neram,
 * with its own planet ruler and end timestamp.
 */
export function activeGoodHora(day: NallaNeramDay, now: number): Hora | null {
  for (const kind of ['rahu', 'yama', 'kuligai'] as const) {
    const part = day[kind];
    if (now >= part.start && now < part.end) return null;
  }
  return day.horas.find((h) => h.quality === 'good' && now >= h.start && now < h.end) ?? null;
}

/** True when the day carries Karinaal (daily caution that is separate from clock-window favourability). */
export function isKarinaalDay(day: NallaNeramDay): boolean {
  return day.specials.some((s) => s.id === 'karinaal');
}
