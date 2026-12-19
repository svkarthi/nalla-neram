/** Calendar date on the civil (wall-clock) calendar of a place; month is 1-12. */
export type CivilDate = { y: number; m: number; d: number };

const DAY_MS = 86_400_000;
const UNIX_EPOCH_JD = 2440587.5;

export const julianDay = (date: Date): number => date.getTime() / DAY_MS + UNIX_EPOCH_JD;
export const fromJulianDay = (jd: number): Date => new Date((jd - UNIX_EPOCH_JD) * DAY_MS);

export const civilToUtcMidnight = ({ y, m, d }: CivilDate): number => Date.UTC(y, m - 1, d);

export function addDays(date: CivilDate, days: number): CivilDate {
  const t = new Date(civilToUtcMidnight(date) + days * DAY_MS);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export const daysBetween = (from: CivilDate, to: CivilDate): number =>
  Math.round((civilToUtcMidnight(to) - civilToUtcMidnight(from)) / DAY_MS);

export const sameDate = (a: CivilDate, b: CivilDate): boolean => a.y === b.y && a.m === b.m && a.d === b.d;

/** 0 = Sunday … 6 = Saturday. */
export const weekdayOf = ({ y, m, d }: CivilDate): number => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

export const daysInMonth = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();

export type Zone = number | { timeZone?: string; utcOffsetMin: number };
const formatters = new Map<string, Intl.DateTimeFormat>();

export function offsetAt(instant: Date, zone: Zone): number {
  if (typeof zone === 'number') return zone;
  const { timeZone, utcOffsetMin } = zone;
  if (!timeZone || (timeZone === 'Asia/Kolkata' && instant.getUTCFullYear() >= 1946)) return utcOffsetMin;
  try {
    let formatter = formatters.get(timeZone);
    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
      });
      formatters.set(timeZone, formatter);
    }
    const parts: Record<string, number> = {};
    for (const part of formatter.formatToParts(instant)) parts[part.type] = Number(part.value);
    const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute);
    return wall / 60000 - Math.floor(instant.getTime() / 60000);
  } catch {
    return utcOffsetMin;
  }
}

/** At a clock change choose the earlier repeated time, or advance across a skipped hour. */
export function localInstant(date: CivilDate, minutes: number, zone: Zone): Date {
  const wall = civilToUtcMidnight(date) + minutes * 60000;
  const before = offsetAt(new Date(wall - DAY_MS), zone);
  const candidate = new Date(wall - before * 60000);
  const actual = offsetAt(candidate, zone);
  if (before === actual) return candidate;
  const adjusted = new Date(wall - actual * 60000);
  return offsetAt(adjusted, zone) === actual ? adjusted : candidate;
}

export function toLocal(instant: Date, zone: Zone): { date: CivilDate; minutes: number } {
  const shifted = new Date(instant.getTime() + offsetAt(instant, zone) * 60_000);
  return {
    date: { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate() },
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes() + shifted.getUTCSeconds() / 60,
  };
}

/** "6:12 AM"-style time in the selected zone, independent of the device time zone. */
export function formatClock(instant: Date | number, zone: Zone): string {
  const { minutes } = toLocal(typeof instant === 'number' ? new Date(instant) : instant, zone);
  const total = Math.floor(minutes + 1e-6);
  const h24 = Math.floor(total / 60) % 24;
  const mm = total % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

/** Start–end clock range in the selected zone. */
export function formatClockRange(range: { start: Date | number; end: Date | number }, zone: Zone): string {
  return `${formatClock(range.start, zone)} – ${formatClock(range.end, zone)}`;
}

export const normalize360 = (deg: number): number => ((deg % 360) + 360) % 360;
