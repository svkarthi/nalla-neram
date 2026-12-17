import { daySummary } from '@core/astro/panchang';
import { specialDays, type SpecialId } from '@core/astro/specialDays';
import { addDays, type CivilDate } from '@core/astro/time';
import { PURPOSE_BY_ID } from '../nalla-naal/data/purposes';
import { judgeDay, type Profile } from '../nalla-naal/logic';
import { dailyTimings, type NallaNeramDay } from './logic';

/** Search once per local day. Minute ticks only read the resulting windows. */
export function upcoming(day: NallaNeramDay, profile: Profile) {
  const { date, place } = day.panchang;
  const tomorrow = daySummary(addDays(date, 1), place);
  const next = dailyTimings(tomorrow, day.basis).calendarNallaNeram;
  const windows = [day.calendarNallaNeram.morning, day.calendarNallaNeram.evening, next.morning, next.evening]
    .flatMap(w => w ? [w] : []);
  let observance: { id: SpecialId; date: CivilDate } | undefined;
  let good: CivilDate | undefined;
  for (let i = 0; i < 31 && (!observance || !good); i++) {
    const summary = i === 0 ? day.panchang : i === 1 ? tomorrow : daySummary(addDays(date, i), place);
    const specials = i === 0 ? day.specials : specialDays(summary);
    const first = specials.find(s => s.id !== 'karinaal');
    if (!observance && first) observance = { id: first.id, date: summary.date };
    if (!good && judgeDay(summary, PURPOSE_BY_ID.general, profile, specials).score >= 60) good = summary.date;
  }
  return { windows, observance, good };
}
