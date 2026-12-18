import { siderealMoon } from '@core/astro/ephemeris';
import { siderealAscendant, tithiIndexAt } from '@core/astro/panchang';
import type { Place } from '@core/astro/sunrise';
import { civilToUtcMidnight, formatClock, offsetAt, julianDay, type CivilDate } from '@core/astro/time';

export type BirthChartResult = {
  nakshatra: number;
  /** 1 to 4 */
  pada: number;
  rashi: number;
  lagna: number;
  tithi: number;
};

/**
 * Computes Janma Nakshatra, Pada, Rashi, Lagna, and Tithi for a birth date,
 * local time (24h `hour` 0-23, `minute` 0-59), and place.
 */
export function computeBirthStar(
  date: CivilDate,
  hour24: number,
  minute: number,
  place: Place,
): BirthChartResult {
  const [instant] = birthInstants(date, hour24 * 60 + minute, place);
  if (!instant) throw new RangeError('Nonexistent local birth time');
  return chartAt(instant, place);
}

/** No instants for a skipped time, two in chronological order for a repeated time. */
export function birthInstants(date: CivilDate, minutes: number, place: Place) {
  const wall = civilToUtcMidnight(date) + minutes * 60_000;
  const offsets = [-1, 1].map(d => offsetAt(new Date(wall + d * 86_400_000), place));
  return [...new Set(offsets)].sort((a, b) => b - a)
    .filter(offset => offsetAt(new Date(wall - offset * 60_000), place) === offset)
    .map(offset => new Date(wall - offset * 60_000));
}

export type Occurrence = 'first' | 'second';

export function resolveBirth(date: CivilDate, minutes: number, place: Place, occurrence?: Occurrence) {
  const times = birthInstants(date, minutes, place);
  const repeated = times.length > 1;
  const instant = times[repeated && occurrence === 'second' ? 1 : 0];
  const problem: 'skipped' | 'repeated' | 'future' | null = !instant ? 'skipped' : repeated && !occurrence ? 'repeated'
    : +instant > Date.now() ? 'future' : null;
  if (problem) return { repeated, problem, chart: null, nearBoundary: false };
  const chart = chartAt(instant, place);
  // A two-minute margin prompts users to check the recorded birth time.
  const nearBoundary = [-120000, 120000].some(delta => {
    const other = chartAt(new Date(+instant + delta), place);
    return other.pada !== chart.pada || other.nakshatra !== chart.nakshatra || other.lagna !== chart.lagna;
  });
  return { repeated, problem: null, chart, nearBoundary };
}

function chartAt(instant: Date, place: Place): BirthChartResult {
  const jd = julianDay(instant);
  const moonDeg = siderealMoon(jd);
  const nakWidth = 360 / 27;
  const nakshatra = Math.floor(moonDeg / nakWidth) % 27;
  const pada = Math.floor((moonDeg % nakWidth) / (nakWidth / 4)) + 1;
  const rashi = Math.floor(moonDeg / 30) % 12;
  const lagna = Math.floor(siderealAscendant(instant, place) / 30) % 12;
  const tithi = tithiIndexAt(instant);
  return { nakshatra, pada, rashi, lagna, tithi };
}

/** Birth time as entered on the local clock, including the leading hour zero. */
export function formatBirthTime(minutes: number) {
  return formatClock(new Date(minutes * 60000), 0).padStart(8, '0');
}
