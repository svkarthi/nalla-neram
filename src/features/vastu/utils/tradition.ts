import { tamilDate } from '@core/astro/panchang';
import { sunTimes, type Place } from '@core/astro/sunrise';
import { addDays, localInstant } from '@core/astro/time';
import { checkFloorSize } from '../data/manaiyadi';

export function measureRoomSide(feet: string, inches: string) {
  return checkFloorSize(feet, inches);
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
