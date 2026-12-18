import { thiyajyamWindows } from '@core/astro/dayExtras';
import { dayPart } from '@core/astro/dayparts';
import { isBadYoga, tithiSeverity } from '@core/astro/inauspicious';
import { isKarinaal } from '@core/astro/karinaal';
import {
  isVishti, karanaSpans, lagnaSpans, moonRashiSpans, nakshatraSpans,
  tamilDate, tithiPosition, tithiSpans, yogaSpans, type Span,
} from '@core/astro/panchang';
import { sunTimes, type Place } from '@core/astro/sunrise';
import { addDays, localInstant, weekdayOf, type CivilDate } from '@core/astro/time';
import { PURPOSES } from '../nalla-naal/data/purposes';
import { combustionState, houseChecks, planetaryCuts, planetaryState } from './planets';
import { rashisForNakshatra } from './logic';

const marriage = PURPOSES.find(p => p.id === 'marriage')!;
const dur = [[14], [9, 12], [4], [8], [6, 12], [4, 9], [1, 2]];
const minute = 60000;
export type Person = { nakshatra: number; rashi: number; lagna?: number };
export type Couple = { bride: Person; groom: Person };
export type Reason = 'month' | 'kari' | 'eclipse' | 'weekday' | 'star' | 'tithi' | 'yoga' | 'vishti'
  | 'rahu' | 'yama' | 'kuligai' | 'dur' | 'varjyam' | 'guru' | 'sukra' | 'seventh' | 'eighth' | 'aspect'
  | 'tara' | 'janma' | 'chandra' | 'chandrashtama' | 'ashtama';

export function personalChecks(person: Person, star: number, moon: number, lagna: number) {
  const tara = ((star - person.nakshatra + 27) % 9) + 1;
  const chandra = ((moon - person.rashi + 12) % 12) + 1;
  const avoid: Reason[] = [];
  const caution: Reason[] = [];
  if ([3, 5, 7].includes(tara)) avoid.push('tara');
  if (tara === 1) caution.push('janma');
  if (chandra === 8) avoid.push('chandrashtama');
  else if (![1, 3, 6, 7, 10, 11].includes(chandra)) caution.push('chandra');
  if (person.lagna !== undefined && (lagna - person.lagna + 12) % 12 === 7) avoid.push('ashtama');
  return { tara, chandra, avoid, caution };
}

// Check all possible Moon positions independently of dates. A birth Lagna
// can add vetoes, but cannot remove a Tara or Chandrabalam condition.
export function hasClearMoonPosition(couple: Couple) {
  return marriage.goodNakshatras.some(star => rashisForNakshatra(star).some(moon =>
    [couple.bride, couple.groom].every(({ nakshatra, rashi }) => {
      const check = personalChecks({ nakshatra, rashi }, star, moon, 0);
      return !check.avoid.length && !check.caution.length;
    })));
}

export type WeddingWindow = {
  from: number;
  until: number;
  status: 'good' | 'caution' | 'avoid';
  bride: ReturnType<typeof personalChecks> | null;
  groom: ReturnType<typeof personalChecks> | null;
  avoid: Reason[];
  caution: Reason[];
  star: number;
  tithi: number;
  moon: number;
  lagna: number;
};
export type WeddingDay = { date: CivilDate; windows: WeddingWindow[]; best: WeddingWindow | null };

export function weddingDay(date: CivilDate, place: Place, couple: Couple | null, peaks: number[]): WeddingDay {
  const { sunrise, sunset, hasSunriseAndSunset } = sunTimes(date, place);
  const start = +sunrise;
  const end = +sunset;
  if (!hasSunriseAndSunset || !(end - start >= minute)) return { date, windows: [], best: null };

  const tamil = tamilDate(date, place);
  const weekday = weekdayOf(date);
  const tithis = tithiSpans(sunrise, sunset);
  const stars = nakshatraSpans(sunrise, sunset);
  const yogas = yogaSpans(sunrise, sunset);
  const karanas = karanaSpans(sunrise, sunset);
  const detailed = couple !== null && couple.bride.lagna !== undefined && couple.groom.lagna !== undefined;
  const common: Reason[] = [];
  if (marriage.avoidMonths.includes(tamil.month)) common.push('month');
  if (isKarinaal(tamil.month, tamil.day)) common.push('kari');
  if (peaks.some(ms => ms >= +localInstant(date, 0, place) && ms < +localInstant(addDays(date, 1), 0, place))) common.push('eclipse');

  const part = (end - start) / 15;
  const blocks = [
    ...(['rahu', 'yama', 'kuligai'] as const).map(reason => ({ reason, ...dayPart(reason, weekday, sunrise, sunset) })),
    ...dur[weekday].map(n => ({ reason: 'dur' as const, start: start + (n - 1) * part, end: start + n * part })),
    ...thiyajyamWindows(stars, sunrise, sunset).map(range => ({ ...range, reason: 'varjyam' as const })),
  ];
  const moons = moonRashiSpans(sunrise, sunset);
  const lagnas = lagnaSpans(place, sunrise, sunset);
  const cuts = [...new Set([
    start, end, ...blocks.flatMap(b => [b.start, b.end]),
    ...[tithis, stars, yogas, karanas, moons, lagnas].flatMap(list => list.map(s => +s.end)),
    ...planetaryCuts(start, end, detailed),
  ])].filter(x => x >= start && x <= end).sort((a, b) => a - b);

  const merged: WeddingWindow[] = [];
  let previousSignature: string | undefined;
  for (let i = 1; i < cuts.length; i++) {
    const from = cuts[i - 1];
    const until = cuts[i];
    const mid = (from + until) / 2;
    const active = (list: Span[]) => list.find(s => +s.end > mid)?.index;
    const star = active(stars);
    const tithi = active(tithis);
    const moon = active(moons);
    const lagna = active(lagnas);
    const yoga = active(yogas);
    const karana = active(karanas);
    if (star === undefined || tithi === undefined || moon === undefined || lagna === undefined
      || yoga === undefined || karana === undefined) continue;
    const bride = couple && personalChecks(couple.bride, star, moon, lagna);
    const groom = couple && personalChecks(couple.groom, star, moon, lagna);
    const avoid = [...common, ...blocks.filter(b => mid >= b.start && mid < b.end).map(b => b.reason)];
    const caution: Reason[] = [];
    if (marriage.badWeekdays.includes(weekday)) caution.push('weekday');
    if (!marriage.goodNakshatras.includes(star)) avoid.push('star');
    if (tithiSeverity(tithi) === 'avoid' || marriage.avoidTithis?.includes(tithiPosition(tithi))) avoid.push('tithi');
    else if (!marriage.goodTithis.includes(tithiPosition(tithi))) caution.push('tithi');
    if (isBadYoga(yoga)) avoid.push('yoga');
    if (isVishti(karana)) avoid.push('vishti');
    const comb = detailed ? null : combustionState(new Date(mid));
    const planets = detailed ? planetaryState(new Date(mid)) : null;
    if (planets ? planets.guruAsta : comb!.guruAsta) avoid.push('guru');
    if (planets ? planets.sukraAsta : comb!.sukraAsta) avoid.push('sukra');
    if (detailed && planets) {
      const houses = houseChecks(planets.signs, moon, lagna);
      if (houses.seventh) avoid.push('seventh');
      if (houses.eighth) avoid.push('eighth');
      if (houses.aspect) caution.push('aspect');
    }
    const status = avoid.length || bride?.avoid.length || groom?.avoid.length ? 'avoid' as const
      : caution.length || bride?.caution.length || groom?.caution.length ? 'caution' as const : 'good' as const;
    const conditions = { status, bride, groom, avoid, caution, star, tithi, moon, lagna };
    const signature = JSON.stringify(conditions);
    const previous = merged[merged.length - 1];
    // Only join touching intervals with identical explanations and chart values.
    if (previous?.until === from && signature === previousSignature) previous.until = until;
    else merged.push({ from, until, ...conditions });
    previousSignature = signature;
  }

  // Round the merged interval inward so displayed minutes stay inside it.
  const windows = merged.flatMap(window => {
    const from = Math.ceil(window.from / minute) * minute;
    const until = Math.floor(window.until / minute) * minute;
    return until > from ? [{ ...window, from, until }] : [];
  });
  const rank = { good: 2, caution: 1, avoid: 0 };
  const best = [...windows].sort((a, b) =>
    rank[b.status] - rank[a.status] || (b.until - b.from) - (a.until - a.from)
  )[0] ?? null;
  return { date, windows, best };
}
