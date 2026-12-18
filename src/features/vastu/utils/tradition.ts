import { tamilDate } from '@core/astro/panchang';
import { sunTimes, type Place } from '@core/astro/sunrise';
import { addDays, localInstant } from '@core/astro/time';

// Vetri Tamil Calendar's favourable whole-foot entries, grouped by the
// traditional themes in the table. Each listed size belongs to one group.
const feetByTheme = {
  wellbeing: [6, 10, 17, 35, 75, 84, 88, 100],
  prosperity: [11, 28, 30, 33, 36, 41, 52, 60, 64, 68, 73, 77, 79, 80, 85, 89, 92, 95, 97],
  progress: [8, 22, 27, 32, 37, 39, 50, 54, 58, 59, 74, 91, 99],
  fortune: [16, 26, 31, 42, 56, 71, 72, 90],
  family: [20, 29, 45, 66],
  travel: [93, 94, 96, 98],
} as const;
type Theme = keyof typeof feetByTheme;
const themes = new Map<number, Theme>();
for (const theme of Object.keys(feetByTheme) as Theme[]) {
  for (const feet of feetByTheme[theme]) themes.set(feet, theme);
}
const favourableFeet = [...themes.keys()].sort((a, b) => a - b);

export function measureRoomSide(feet: string, inches: string) {
  if (!/^\d{1,3}$/.test(feet) || !/^\d{0,2}$/.test(inches) || Number(inches) > 11) return null;
  const value = Number(feet) + Number(inches) / 12;
  if (!(value > 0)) return null;
  const status = value < 6 || value > 100 || Number(inches) !== 0 ? 'unmapped'
    : favourableFeet.includes(value) ? 'favourable' : 'unfavourable';
  const lower = favourableFeet.filter(size => size < value).at(-1);
  const upper = favourableFeet.find(size => size > value);
  return { status, theme: status === 'favourable' ? themes.get(value) : undefined,
    alternatives: [lower, upper].filter(size => size !== undefined) };
}

// The published clock table is anchored at 06:00. Sunrise mode is an
// explicit local adjustment of that table, including outside India.
// The convention assigns the final 36 minutes of the 90-minute period to pooja.
const wakingSchedule = new Map([
  [0, { day: 10, offset: 120 }], [1, { day: 21, offset: 192 }],
  [3, { day: 11, offset: 48 }], [4, { day: 6, offset: 504 }],
  [6, { day: 11, offset: 48 }], [7, { day: 8, offset: 240 }],
  [9, { day: 12, offset: 192 }], [10, { day: 22, offset: 192 }],
]);

export type VastuBasis = 'sunrise' | 'fixed';

export function vastuDays(year: number, place: Place, basis: VastuBasis = 'sunrise') {
  const days = [];
  for (let date = { y: year, m: 1, d: 1 }; date.y === year; date = addDays(date, 1)) {
    const tamil = tamilDate(date, place);
    const entry = wakingSchedule.get(tamil.month);
    if (entry?.day !== tamil.day) continue;
    const sun = sunTimes(date, place);
    if (basis === 'sunrise' && !sun.hasSunriseAndSunset) continue;
    const start = basis === 'fixed' ? +localInstant(date, 360 + entry.offset, place)
      : +sun.sunrise + entry.offset * 60_000;
    days.push({ date, tamil, waking: new Date(start), pooja: new Date(start + 54 * 60_000), end: new Date(start + 90 * 60_000) });
  }
  return days;
}

export function upcomingVastuDays(days: ReturnType<typeof vastuDays>, now: Date) {
  return days.filter(day => day.end > now).slice(0, 8);
}
