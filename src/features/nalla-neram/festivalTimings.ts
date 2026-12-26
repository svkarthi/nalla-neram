import { intersectIntervals, subtractIntervals, type Interval } from '@core/astro/intervals';
import { GREGORIAN_MONTHS, SPECIAL_DAYS } from '@core/astro/names';
import { daySummary, rashiAt, tithiSpans, type Span, type TamilDate } from '@core/astro/panchang';
import { specialDays, type SpecialId } from '@core/astro/specialDays';
import type { Place } from '@core/astro/sunrise';
import { addDays, daysBetween, formatClock, julianDay, localInstant, sameDate, toLocal, weekdayOf, type CivilDate } from '@core/astro/time';
import type { Bilingual } from '@core/i18n';

import { nallaNeramDay, type DayPartBasis, type NallaNeramDay } from './logic';

export type FestivalRitualSlot = {
  label: Bilingual;
  window: Interval;
  /** True when the slot is a general household Nalla Neram suggestion rather than a strict Tithi/Kaala rule. */
  isGeneral?: boolean;
};

export type FestivalTimingCard = {
  id: SpecialId;
  festival: Bilingual;
  heading: Bilingual;
  tip: Bilingual;
  slots: FestivalRitualSlot[];
  /** When an annual festival has two consecutive qualifying dates, lists both dates for direct navigation. */
  alternateDates?: CivilDate[];
};

export type UpcomingFestivalTiming = {
  date: CivilDate;
  weekday: number;
  tamil: TamilDate;
  card: FestivalTimingCard;
};

const pair = (ta: string, en: string): Bilingual => ({ ta, en });
const MIN = 60_000;
const HOUR = 60 * MIN;
const MIN_SLOT_MS = 15 * MIN;
const PRADOSHA_MS = 144 * MIN;

export const RITUAL_FESTIVAL_IDS: SpecialId[] = [
  'pongal',
  'mattuPongal',
  'thaiAmavasai',
  'mahaShivaratri',
  'tamilNewYear',
  'akshayaTritiya',
  'aadiAmavasai',
  'aadiPerukku',
  'krishnaJayanthi',
  'vinayakaChaturthi',
  'mahalayaAmavasai',
  'navarathri',
  'saraswatiPooja',
  'vijayadashami',
  'deepavali',
  'karthigaiDeepam',
];

const RITUAL_SET = new Set<SpecialId>(RITUAL_FESTIVAL_IDS);

/** Converts `day.panchang.tithi` spans into explicit `[start, end]` intervals matching `tithiIndex`. */
export function tithiIntervalsInDay(
  tithis: Span[],
  sunriseMs: number,
  nextSunriseMs: number,
  targetIndex: number,
): Interval[] {
  const out: Interval[] = [];
  let cursor = sunriseMs;
  for (const span of tithis) {
    const end = Math.min(span.end.getTime(), nextSunriseMs);
    if (span.index === targetIndex && end > cursor) {
      out.push({ start: cursor, end });
    }
    cursor = Math.max(cursor, end);
  }
  return out;
}

/** True only for annual Bhadrapada / Aavani Vinayagar Chaturthi (prev New Moon in Simha = rashi 4). */
export function isAnnualVinayagarChaturthi(day: NallaNeramDay): boolean {
  const { sunrise, sunset, tithi } = day.panchang;
  const noonMs = (+sunrise + +sunset) / 2;
  const chaturthi = tithiIntervalsInDay(tithi, +sunrise, +day.panchang.nextSunrise, 3);
  if (chaturthi.length === 0) return false;
  const refMs = Math.min(Math.max(noonMs, chaturthi[0].start), chaturthi[0].end);
  const prevNm = julianDay(new Date(refMs - 3.5 * 24 * HOUR));
  const nextNm = julianDay(new Date(refMs + 26.0 * 24 * HOUR));
  return rashiAt(prevNm) === 4 && rashiAt(nextNm) === 5;
}

function generalSlots(day: NallaNeramDay, period: 'morning' | 'later'): FestivalRitualSlot[] {
  const { date, place, sunrise, sunset, nextSunrise } = day.panchang;
  const noon = +localInstant(date, 720, place);
  const solarNoon = Math.round((+sunrise + +sunset) / 2);
  const morning = period === 'morning';
  const periodWindow = morning ? { start: +sunrise, end: noon } : { start: noon, end: +nextSunrise };
  const blocked = [day.rahu, day.yama];
  const candidates = [
    { window: day.calendarNallaNeram[morning ? 'morning' : 'evening'], gowri: false },
    // The two Thirukanitha Gowri slots follow daylight fractions. Either can land before noon.
    ...Object.values(day.gowriNallaNeram).map((window) => ({ window, gowri: true })),
  ];
  const labelFor = (gowri: boolean, kind: 'morning' | 'midday' | 'later') =>
    kind === 'morning'
      ? gowri
        ? pair('காலை கௌரி நல்ல நேரம் (பொது)', 'Morning Gowri Nalla Neram (General)')
        : pair('காலை பொதுவான நல்ல நேரம்', 'Morning General Nalla Neram')
      : kind === 'midday'
        ? gowri
          ? pair('நண்பகல் கௌரி நல்ல நேரம் (பொது)', 'Midday Gowri Nalla Neram (General)')
          : pair('நண்பகல் பொதுவான நல்ல நேரம்', 'Midday General Nalla Neram')
        : gowri
          ? pair('பிற்பகல் அல்லது மாலை கௌரி நல்ல நேரம்', 'Afternoon or evening Gowri Nalla Neram (General)')
          : pair('பிற்பகல் அல்லது மாலை நல்ல நேரம்', 'Afternoon or evening Nalla Neram (General)');

  const slots: FestivalRitualSlot[] = [];
  for (const { window, gowri } of candidates) {
    if (!window) continue;
    const insidePeriod = intersectIntervals([window], [periodWindow]);
    for (const w of subtractIntervals(insidePeriod, blocked)) {
      const duplicate = slots.some((s) => Math.abs(s.window.start - w.start) < 10 * MIN && Math.abs(s.window.end - w.end) < 10 * MIN);
      if (!duplicate && w.end - w.start >= MIN_SLOT_MS) {
        slots.push({ label: labelFor(gowri, morning ? 'morning' : 'later'), window: w, isGeneral: true });
      }
    }
  }
  if (morning && slots.length === 0) {
    // In western-edge timezone cities (e.g. Kuala Lumpur, Dallas DST), solar noon is past 1:00 PM
    // so the pre-solar-noon slot can straddle 12:00 PM; preserve it with an honest midday label.
    for (const { window, gowri } of candidates) {
      if (!window) continue;
      const preSolar = intersectIntervals([window], [{ start: +sunrise, end: Math.max(noon, solarNoon) }]);
      for (const w of subtractIntervals(preSolar, blocked)) {
        const duplicate = slots.some((s) => Math.abs(s.window.start - w.start) < 10 * MIN && Math.abs(s.window.end - w.end) < 10 * MIN);
        if (!duplicate && w.end - w.start >= MIN_SLOT_MS) {
          const kind = w.end <= noon ? 'morning' : w.start >= noon ? 'later' : 'midday';
          slots.push({ label: labelFor(gowri, kind), window: w, isGeneral: true });
        }
      }
    }
  }
  if (morning && slots.length === 0) {
    return day.muhurthaWindows.map((window) => ({
      label: pair('காலை பொதுவான சுப நேரம்', 'Morning general auspicious window'),
      window,
      isGeneral: true,
    }));
  }
  return slots;
}

function generalDaySlots(day: NallaNeramDay): FestivalRitualSlot[] {
  const morning = generalSlots(day, 'morning');
  const first = morning[0];
  const second = generalSlots(day, 'later')[0] ??
    morning.find(slot => first && slot.window.start >= first.window.end);
  return [...morning.slice(0, 1), ...(second ? [second] : [])];
}

/** Exact overlap of Amavasai (tithi 29) with Pradosha (`sunset .. sunset + 144 min`) on a given date. */
function amavasaiPradoshaOn(date: CivilDate, place: Place): Interval[] {
  const s = daySummary(date, place);
  const start = s.sunset.getTime();
  const end = start + PRADOSHA_MS;
  const spans = tithiSpans(new Date(start), new Date(end));
  return tithiIntervalsInDay(spans, start, end, 29).filter((w) => w.end - w.start >= MIN_SLOT_MS);
}

/**
 * Formats a ritual clock range, explicitly appending `மறுநாள் (<date>)` / `Next day (<date>)`
 * whenever either endpoint crosses midnight onto a following civil date.
 */
export function formatFestivalRange(
  window: Interval,
  baseDate: CivilDate,
  place: Place,
  tr: (b: Bilingual) => string,
  nextDayLabel: string,
): string {
  const sLocal = toLocal(new Date(window.start), place);
  const eLocal = toLocal(new Date(window.end), place);
  const sClock = formatClock(window.start, place);
  const eClock = formatClock(window.end, place);
  const fmtDate = (d: CivilDate) =>
    `${d.d} ${tr(GREGORIAN_MONTHS[d.m - 1])}${d.y === baseDate.y ? '' : ' ' + d.y}`;
  const startOffset = daysBetween(baseDate, sLocal.date);
  const endOffset = daysBetween(baseDate, eLocal.date);

  if (startOffset === 0 && endOffset === 0) return `${sClock} – ${eClock}`;
  if (endOffset === 1 && (startOffset === 0 || startOffset === 1)) {
    return `${sClock} – ${eClock} (${nextDayLabel}, ${fmtDate(eLocal.date)})`;
  }
  // Both dates appear on either festival day. Keep earlier slots unambiguous
  // without describing yesterday as tomorrow in the card or its shared text.
  if (sameDate(sLocal.date, eLocal.date)) return `${sClock} – ${eClock} (${fmtDate(sLocal.date)})`;
  return `${fmtDate(sLocal.date)} ${sClock} – ${fmtDate(eLocal.date)} ${eClock}`;
}

function buildCardFor(id: SpecialId, day: NallaNeramDay): FestivalTimingCard | null {
  const { sunrise, sunset, nextSunrise, date, place, tithi } = day.panchang;
  const sunriseMs = +sunrise;
  const sunsetMs = +sunset;
  const nextRiseMs = +nextSunrise;
  const daylight = sunsetMs - sunriseMs;
  const localNoon = +localInstant(date, 720, place);
  const festival = SPECIAL_DAYS[id];

  switch (id) {
    case 'pongal':
      return {
        id,
        festival,
        heading: pair('பொங்கல் வைக்க பொதுவான நல்ல நேரம்', 'General Nalla Neram for boiling Pongal'),
        tip: pair(
          'இவை ராகு காலம், எமகண்டம் நீக்கிய பொதுவான நல்ல நேரங்கள். சூரிய உதயத்திற்குப் பின் கிழக்கு நோக்கி பொங்கல் வைப்பது மரபு; குறிப்பிட்ட பஞ்சாங்க முகூர்த்தத்திற்கு குடும்பப் பஞ்சாங்கத்தைச் சரிபார்க்கவும்.',
          'General auspicious morning windows excluding Rahu Kalam & Yamagandam. Check your family almanac if following a specific sankranti lagnam.',
        ),
        slots: generalSlots(day, 'morning'),
      };

    case 'mattuPongal':
      return {
        id,
        festival,
        heading: pair('மாட்டுப் பொங்கல் · பொதுவான நல்ல நேரம்', 'Mattu Pongal · General Nalla Neram'),
        tip: pair(
          'ராகு காலம், எமகண்டம் நீக்கிய பொதுவான நல்ல நேரங்களில் கோபூஜை மற்றும் பொங்கல் வழிபாடு செய்யலாம்.',
          'Available general auspicious windows excluding Rahu Kalam and Yamagandam.',
        ),
        slots: generalDaySlots(day),
      };

    case 'tamilNewYear':
      return {
        id,
        festival,
        heading: pair('புத்தாண்டு வழிபாடு & பொதுவான நல்ல நேரம்', 'Tamil New Year Pooja & General Nalla Neram'),
        tip: pair(
          'அதிகாலை பிரம்ம முகூர்த்தத்தில் கனி தரிசனம் செய்து, காலை பொதுவான நல்ல நேரத்தில் புத்தாண்டு வழிபாடு செய்யலாம்.',
          'Early-morning darshan in Brahma Muhurtham followed by general morning Nalla Neram.',
        ),
        slots: [
          { label: pair('அதிகாலை பிரம்ம முகூர்த்தம்', 'Pre-dawn Brahma Muhurtham'), window: day.brahmaMuhurtham },
          ...generalSlots(day, 'morning').slice(0, 1),
        ],
      };

    case 'akshayaTritiya': {
      // Both Pooja and Gold Purchase MUST fall strictly inside Shukla Tritiya (tithi index 2).
      const tritiya = tithiIntervalsInDay(tithi, sunriseMs, nextRiseMs, 2);
      if (tritiya.length === 0) return null;
      const pooja = intersectIntervals(tritiya, [{ start: sunriseMs, end: localNoon }]).filter(
        (w) => w.end - w.start >= MIN_SLOT_MS,
      );
      const purchaseClean = subtractIntervals(tritiya, [day.rahu, day.yama]).filter(
        (w) => w.end - w.start >= MIN_SLOT_MS,
      );
      const slots: FestivalRitualSlot[] = [
        ...pooja.map((w) => ({
          label: pair('அட்சய திருதியை பூஜை (திருதியை காலை)', 'Akshaya Tritiya Pooja (Morning Tritiya)'),
          window: w,
        })),
        ...purchaseClean.map((w, idx) => ({
          label:
            purchaseClean.length === 1
              ? pair('தங்கம் / சுப பொருள் வாங்க (திருதியை)', 'Gold / auspicious purchase (in Tritiya)')
              : pair(`தங்கம் வாங்க · பகுதி ${idx + 1} (திருதியை)`, `Gold purchase · Slot ${idx + 1} (in Tritiya)`),
          window: w,
        })),
      ];
      if (slots.length === 0) {
        slots.push({
          label: pair('அட்சய திருதியை திதி நேரம்', 'Active Tritiya Tithi window'),
          window: tritiya[0],
        });
      }
      return {
        id,
        festival,
        heading:
          pooja.length > 0
            ? pair('பூஜை & தங்கம் வாங்க உகந்த நேரம் (திருதியை)', 'Pooja & Gold Purchase Timings (in Tritiya)')
            : pair('தங்கம் / சுப பொருள் வாங்க உகந்த நேரம் (திருதியை)', 'Gold Purchase Timings (in Tritiya)'),
        tip: pair(
          'அனைத்து நேரங்களும் வளர்பிறை திருதியை திதிக்குள் கணக்கிடப்பட்டவை. கொள்முதல் நேரங்களில் ராகு காலமும் எமகண்டமும் நீக்கப்பட்டுள்ளன.',
          'All timings are strictly bounded to active Shukla Tritiya tithi, excluding Rahu Kalam & Yamagandam for purchases.',
        ),
        slots,
      };
    }

    case 'aadiPerukku':
      return {
        id,
        festival,
        heading: pair('ஆடிப்பெருக்கு · பொதுவான நல்ல நேரம்', 'Aadi Perukku · General Nalla Neram'),
        tip: pair(
          'காலை பொதுவான நல்ல நேரத்தில் (ராகு·எமகண்டம் நீக்கி) நீர்நிலை வழிபாடு மற்றும் மஞ்சள் சரடு அணிவது மரபு.',
          'General morning auspicious windows (excluding Rahu & Yama) for Aadi Perukku worship.',
        ),
        slots: generalSlots(day, 'morning'),
      };

    case 'vinayakaChaturthi': {
      // Only annual Bhadrapada / Aavani Vinayagar Chaturthi gets the Madhyahna Ganesh Pooja card.
      if (!isAnnualVinayagarChaturthi(day)) return null;
      const chaturthi = tithiIntervalsInDay(tithi, sunriseMs, nextRiseMs, 3);
      const madhyahna: Interval = { start: sunriseMs + Math.round((2 * daylight) / 5), end: sunriseMs + Math.round((3 * daylight) / 5) };
      const pooja = intersectIntervals([madhyahna], chaturthi).filter((w) => w.end - w.start >= MIN_SLOT_MS);
      const slots: FestivalRitualSlot[] =
        pooja.length > 0
          ? pooja.map((w) => ({
              label: pair('மத்யாஹ்ன விநாயகர் பூஜை (சதுர்த்தி)', 'Madhyahna Vinayagar Pooja (in Chaturthi)'),
              window: w,
            }))
          : intersectIntervals([{ start: sunriseMs, end: sunsetMs }], chaturthi)
              .filter((w) => w.end - w.start >= MIN_SLOT_MS)
              .map((w) => ({
                label: pair('சதுர்த்தி பகல் விநாயகர் பூஜை', 'Daytime Chaturthi Pooja'),
                window: w,
              }));
      if (slots.length === 0) return null;
      return {
        id,
        festival,
        heading: pair('விநாயகர் சதுர்த்தி மத்யாஹ்ன பூஜை நேரம்', 'Vinayagar Chaturthi Madhyahna Pooja'),
        tip: pair(
          'ஆவணி சுக்ல சதுர்த்தியில் மத்யாஹ்ன (நண்பகல்) காலமும் சதுர்த்தி திதியும் சேரும் நேரம் விநாயகர் பூஜைக்கு மிகச்சிறப்பு.',
          'Calculated from the overlap of Madhyahna (midday fifth) with Shukla Chaturthi tithi.',
        ),
        slots,
      };
    }

    case 'krishnaJayanthi': {
      const ashtami = tithiIntervalsInDay(tithi, sunriseMs, nextRiseMs, 22);
      const mid = Math.round((sunsetMs + nextRiseMs) / 2);
      const nishitha: Interval = { start: mid - 24 * MIN, end: mid + 24 * MIN };
      const nishithaHit = intersectIntervals([nishitha], ashtami).filter((w) => w.end - w.start >= 5 * MIN);
      const slots: FestivalRitualSlot[] = [];
      if (nishithaHit.length > 0) {
        slots.push({
          label: pair('நிஷிதா கால பூஜை (அஷ்டமி நள்ளிரவு)', 'Nishitha Kaala Pooja (Ashtami midnight)'),
          window: nishithaHit[0],
        });
      } else if (ashtami.length > 0) {
        slots.push({
          label: pair('அஷ்டமி திதி வழிபாட்டு நேரம்', 'Active Ashtami Tithi window'),
          window: ashtami[0],
        });
      }
      const householdSlot = generalSlots(day, 'later')[0];
      if (householdSlot) {
        slots.push({
          label: pair('பிற்பகல் அல்லது மாலை இல்ல வழிபாடு (பொது)', 'Optional afternoon or evening household worship (General)'),
          window: householdSlot.window,
          isGeneral: true,
        });
      }
      if (slots.length === 0) return null;
      return {
        id,
        festival,
        heading: pair('கிருஷ்ண ஜெயந்தி நிஷிதா & இல்ல வழிபாட்டு நேரம்', 'Krishna Jayanthi Nishitha & Household Pooja'),
        tip: pair(
          'அஷ்டமியும் இரவின் நடுப்பகுதியும் சேரும்போது நிஷிதா பூஜை நேரம் காட்டப்படும். அஷ்டமி திதி நேரமோ இல்ல வழிபாட்டுக்கான பொதுவான நல்ல நேரமோ கிடைக்கலாம்.',
          'Nishitha Pooja appears when Ashtami overlaps the middle of the night. Other slots may show the active Ashtami period or optional household worship.',
        ),
        slots,
      };
    }

    case 'navarathri':
      return {
        id,
        festival,
        heading: pair('கொலு வைக்க & வழிபாடு · பொதுவான நல்ல நேரம்', 'Golu & Navarathri · General Nalla Neram'),
        tip: pair(
          'ராகு காலம், எமகண்டம் நீக்கிய பொதுவான நல்ல நேரங்களில் கொலு அமைத்து வழிபாடு தொடங்கலாம்.',
          'Available general auspicious windows excluding Rahu Kalam and Yamagandam.',
        ),
        slots: generalDaySlots(day),
      };

    case 'saraswatiPooja':
      return {
        id,
        festival,
        heading: pair('ஆயுத & சரஸ்வதி பூஜை · பொதுவான நல்ல நேரம்', 'Ayudha & Saraswati Pooja · General Nalla Neram'),
        tip: pair(
          'புத்தகங்கள், கருவிகள் மற்றும் வாகனங்களுக்கு ராகு·எமகண்டம் நீக்கிய பொதுவான நல்ல நேரங்களில் பூஜை செய்யலாம்.',
          'General auspicious windows (excluding Rahu & Yama) for Ayudha and Saraswati Pooja.',
        ),
        slots: [...generalSlots(day, 'morning'), ...generalSlots(day, 'later').slice(0, 1)],
      };

    case 'vijayadashami':
      return {
        id,
        festival,
        heading: pair('வித்யாரம்பம் & புதிய தொடக்கம் · பொதுவான நல்ல நேரம்', 'Vidyarambham & New Starts · General Nalla Neram'),
        tip: pair(
          'ராகு காலம், எமகண்டம் நீக்கிய காலை பொதுவான நல்ல நேரங்கள் வித்யாரம்பம் மற்றும் புதிய முயற்சிகளுக்கு உகந்தவை.',
          'General morning auspicious windows (excluding Rahu & Yama) suited for Vidyarambham.',
        ),
        slots: generalSlots(day, 'morning'),
      };

    case 'deepavali': {
      // Ganga Snanam is strictly on Tamil Deepavali (Naraka Chaturdashi pre-dawn).
      // Lakshmi Pooja is calculated from Pradosha ∩ Amavasai (same evening or following evening if Amavasai starts later).
      const todayLakshmi = amavasaiPradoshaOn(date, place);
      const nextDate = addDays(date, 1);
      const nextDayLakshmi = todayLakshmi.length === 0 ? amavasaiPradoshaOn(nextDate, place) : [];
      const lakshmiWindows = todayLakshmi.length > 0 ? todayLakshmi : nextDayLakshmi;

      const slots: FestivalRitualSlot[] = [
        { label: pair('கங்கா ஸ்நானம் (அதிகாலை எண்ணெய் குளியல்)', 'Ganga Snanam (Pre-dawn Oil Bath)'), window: day.brahmaMuhurtham },
        ...generalSlots(day, 'morning').slice(0, 1),
        ...lakshmiWindows.map((w) => ({
          label:
            todayLakshmi.length > 0
              ? pair('லட்சுமி பூஜை (பிரதோஷ அமாவாசை)', 'Lakshmi Pooja (Amavasai–Pradosha)')
              : pair('லட்சுமி பூஜை (மறுநாள் பிரதோஷ அமாவாசை)', 'Lakshmi Pooja (Next-day Amavasai–Pradosha)'),
          window: w,
        })),
      ];
      return {
        id,
        festival,
        heading: pair('கங்கா ஸ்நானம் & லட்சுமி பூஜை நேரம்', 'Ganga Snanam & Lakshmi Pooja Timings'),
        tip: pair(
          'தமிழ் தீபாவளி அதிகாலையில் கங்கா ஸ்நானம் செய்வது மரபு. லட்சுமி பூஜை அமாவாசை–பிரதோஷம் சேரும் மாலை நேரத்திற்கு கணக்கிடப்பட்டுள்ளது (சில ஆண்டுகளில் மறுநாள் மாலை வரும்).',
          'Ganga Snanam is on Tamil Deepavali pre-dawn. Lakshmi Pooja follows the Amavasai–Pradosha overlap, which can fall on the following evening.',
        ),
        slots,
      };
    }

    case 'karthigaiDeepam': {
      const homeLamp: Interval = { start: sunsetMs, end: sunsetMs + 90 * MIN };
      return {
        id,
        festival,
        heading: pair('வீட்டில் தீபம் ஏற்றும் நேரம் (உள்ளூர் அஸ்தமனம்)', 'Home Lamp Lighting (Local Sunset)'),
        tip: pair(
          'இது உங்கள் ஊர் சூரிய அஸ்தமனத்தின் அடிப்படையிலான வீட்டு தீபம் ஏற்றும் நேரம். திருவண்ணாமலை மகாதீபம் கோவில் அறிவிக்கும் நேரத்தைப் பின்பற்றவும்.',
          'Local sunset window for home lamp lighting. For Tiruvannamalai Maha Deepam, follow the temple’s confirmed schedule.',
        ),
        slots: [
          { label: pair('வீட்டில் தீபம் ஏற்றும் நேரம்', 'Home lamp lighting window'), window: homeLamp },
          ...generalSlots(day, 'morning').slice(0, 1),
        ],
      };
    }

    case 'mahaShivaratri': {
      const nightLen = nextRiseMs - sunsetMs;
      const q = Math.round(nightLen / 4);
      const mid = Math.round((sunsetMs + nextRiseMs) / 2);
      return {
        id,
        festival,
        heading: pair('நான்கு கால பூஜை & நிஷிதா காலம்', 'Four-Kaala Night Pooja & Nishitha Kaalam'),
        tip: pair(
          'மாலை சூரிய அஸ்தமனம் முதல் மறுநாள் சூரிய உதயம் வரை நான்கு கால சிவ வழிபாடு; நள்ளிரவு தாண்டிய நேரங்கள் மறுநாள் தேதியுடன் காட்டப்பட்டுள்ளன.',
          'All four night Yaama periods from sunset to next sunrise; post-midnight slots include the next-day date.',
        ),
        slots: [
          { label: pair('முதல் கால பூஜை', '1st Kaala Pooja'), window: { start: sunsetMs, end: sunsetMs + q } },
          { label: pair('இரண்டாம் கால பூஜை', '2nd Kaala Pooja'), window: { start: sunsetMs + q, end: sunsetMs + 2 * q } },
          { label: pair('நிஷிதா காலம் (நள்ளிரவு சிறப்பு)', 'Nishitha Kaalam (Midnight peak)'), window: { start: mid - 24 * MIN, end: mid + 24 * MIN } },
          { label: pair('மூன்றாம் கால பூஜை', '3rd Kaala Pooja'), window: { start: sunsetMs + 2 * q, end: sunsetMs + 3 * q } },
          { label: pair('நான்காம் கால பூஜை', '4th Kaala Pooja'), window: { start: sunsetMs + 3 * q, end: nextRiseMs } },
        ],
      };
    }

    case 'thaiAmavasai':
    case 'aadiAmavasai':
    case 'mahalayaAmavasai': {
      // Strictly intersect with active Amavasai (tithi index 29).
      const amavasai = tithiIntervalsInDay(tithi, sunriseMs, nextRiseMs, 29);
      if (amavasai.length === 0) return null;
      const morningAmavasai = intersectIntervals([{ start: sunriseMs, end: localNoon }], amavasai);
      const tharpanam = subtractIntervals(morningAmavasai, [day.rahu, day.yama]).filter(
        (w) => w.end - w.start >= MIN_SLOT_MS,
      );
      const slots: FestivalRitualSlot[] = tharpanam.map((w, idx) => ({
        label:
          tharpanam.length === 1
            ? pair('காலை இல்ல தர்ப்பண நேரம் (அமாவாசை)', 'Morning Household Tharpanam (in Amavasai)')
            : pair(`காலை இல்ல தர்ப்பணம் ${idx + 1} (அமாவாசை)`, `Morning Tharpanam ${idx + 1} (in Amavasai)`),
        window: w,
      }));

      // For Mahalaya Amavasai, also show classical Shraddha windows (Kutup & Aparahna) separately from household Tharpanam.
      if (id === 'mahalayaAmavasai') {
        const muhurta = daylight / 15;
        const kutup: Interval = { start: sunriseMs + Math.round(7 * muhurta), end: sunriseMs + Math.round(8 * muhurta) };
        const aparahnaSpan: Interval = { start: sunriseMs + Math.round(9 * muhurta), end: sunriseMs + Math.round(12 * muhurta) };
        for (const w of intersectIntervals([kutup], amavasai).filter((x) => x.end - x.start >= MIN_SLOT_MS)) {
          slots.push({ label: pair('குதுப் சிராத்த காலம் (அமாவாசை)', 'Kutup Shraddha Window (in Amavasai)'), window: w });
        }
        for (const w of intersectIntervals([aparahnaSpan], amavasai).filter((x) => x.end - x.start >= MIN_SLOT_MS)) {
          slots.push({ label: pair('அபராஹ்ன சிராத்த காலம் (அமாவாசை)', 'Aparahna Shraddha Window (in Amavasai)'), window: w });
        }
      }

      const daytimeOnly = slots.length === 0;
      if (daytimeOnly) {
        // If Amavasai begins after noon (afternoon/evening only), show its exact active daytime overlap honestly.
        const dayAmavasai = intersectIntervals([{ start: sunriseMs, end: sunsetMs }], amavasai).filter(
          (w) => w.end - w.start >= MIN_SLOT_MS,
        );
        for (const w of dayAmavasai) {
          slots.push({ label: pair('பகல் அமாவாசை திதி நேரம்', 'Daytime Amavasai Tithi window'), window: w });
        }
      }
      if (slots.length === 0) return null;

      return {
        id,
        festival,
        heading:
          daytimeOnly
            ? pair('பகல் அமாவாசை திதி நேரம்', 'Daytime Amavasai Tithi')
            : id === 'mahalayaAmavasai'
              ? pair('தர்ப்பணம் & சிராத்த உகந்த நேரம் (அமாவாசை)', 'Tharpanam & Shraddha Timings (in Amavasai)')
              : pair('தர்ப்பணம் செய்ய உகந்த நேரம் (அமாவாசை)', 'Auspicious Tharpanam Window (in Amavasai)'),
        tip: daytimeOnly
          ? pair(
              'பகலில் அமாவாசை நீடிக்கும் நேரம் இது. சடங்கு நேரத்தைக் குடும்ப வழக்கப்படி உறுதிப்படுத்துங்கள்.',
              'This is the daytime overlap with Amavasai. Confirm the ritual time with your family or priest.',
            )
          : id === 'mahalayaAmavasai'
            ? pair(
                'அமாவாசை திதியுடன் பொருந்தும் காலை இல்ல தர்ப்பணம், குதுப், அபராஹ்ன சிராத்த நேரங்கள் கிடைக்கும்போது தனித்தனியாகக் காட்டப்படும்.',
                'Available morning Tharpanam, Kutup and Aparahna Shraddha slots are listed separately. Each falls within the active Amavasai lunar day.',
              )
            : pair(
                'காலை அமாவாசை திதிக்குள் ராகு காலம், எமகண்டம் தவிர்த்து தர்ப்பணம் செய்ய உகந்த நேரம்.',
                'Calculated strictly within active morning Amavasai tithi, excluding Rahu Kalam and Yamagandam.',
              ),
        slots,
      };
    }

    default:
      return null;
  }
}

function mergeDualVinayagarCards(
  firstDate: CivilDate,
  firstCard: FestivalTimingCard,
  secondDate: CivilDate,
  secondCard: FestivalTimingCard,
): FestivalTimingCard {
  const fmtDay = (d: CivilDate) => `${d.d} ${GREGORIAN_MONTHS[d.m - 1].en}`;
  const fmtDayTa = (d: CivilDate) => `${d.d} ${GREGORIAN_MONTHS[d.m - 1].ta}`;
  const existingSlots = firstCard.slots.map((s) => ({
    ...s,
    label: pair(
      `விருப்பம் 1 (${fmtDayTa(firstDate)}) · ${s.label.ta}`,
      `Option 1 (${fmtDay(firstDate)}) · ${s.label.en}`,
    ),
  }));
  const addedSlots = secondCard.slots.map((s) => ({
    ...s,
    label: pair(
      `விருப்பம் 2 (${fmtDayTa(secondDate)}) · ${s.label.ta}`,
      `Option 2 (${fmtDay(secondDate)}) · ${s.label.en}`,
    ),
  }));
  return {
    ...firstCard,
    slots: [...existingSlots, ...addedSlots],
    alternateDates: [firstDate, secondDate],
    tip: pair(
      `${fmtDayTa(firstDate)} மற்றும் ${fmtDayTa(secondDate)} ஆகிய இரு அடுத்தடுத்த நாட்களிலும் நண்பகல் சுக்ல சதுர்த்தி பொருந்துகிறது. உங்கள் குடும்பம் / உள்ளூர் திருக்கணிதக் கோவில் மரபுப்படி ஒன்றைத் தேர்வு செய்யவும்.`,
      `Both ${fmtDay(firstDate)} and ${fmtDay(secondDate)} have a midday Shukla Chaturthi overlap. Families follow their local Thirukanitha convention or temple observance date.`,
    ),
  };
}

/** Returns festival ritual timing cards for any major Tamil festivals falling on `day`. */
export function festivalTimingsForDay(day: NallaNeramDay, includeAdjacent = true): FestivalTimingCard[] {
  const cards: FestivalTimingCard[] = [];
  for (const s of day.specials) {
    if (!RITUAL_SET.has(s.id)) continue;
    let card = buildCardFor(s.id, day);
    if (!card || card.slots.length === 0) continue;
    if (includeAdjacent && card.id === 'vinayakaChaturthi') {
      const prevDate = addDays(day.panchang.date, -1);
      const nextDate = addDays(day.panchang.date, 1);
      const prevDay = nallaNeramDay(prevDate, day.panchang.place, day.basis);
      const prevCard = prevDay.specials.some((sp) => sp.id === 'vinayakaChaturthi')
        ? buildCardFor('vinayakaChaturthi', prevDay)
        : null;
      if (prevCard && prevCard.slots.length > 0) {
        card = mergeDualVinayagarCards(prevDate, prevCard, day.panchang.date, card);
      } else {
        const nextDay = nallaNeramDay(nextDate, day.panchang.place, day.basis);
        const nextCard = nextDay.specials.some((sp) => sp.id === 'vinayakaChaturthi')
          ? buildCardFor('vinayakaChaturthi', nextDay)
          : null;
        if (nextCard && nextCard.slots.length > 0) {
          card = mergeDualVinayagarCards(day.panchang.date, card, nextDate, nextCard);
        }
      }
    }
    cards.push(card);
  }
  return cards;
}

/**
 * Scans forward from `fromDate` (up to `horizonDays`) using lightweight `daySummary` first,
 * computing full timings only on matching festival dates.
 */
export function upcomingFestivalTimings(
  fromDate: CivilDate,
  place: Place,
  basis: DayPartBasis = 'sun',
  horizonDays = 366,
): UpcomingFestivalTiming[] {
  const out: UpcomingFestivalTiming[] = [];
  let cur = fromDate;
  for (let i = 0; i < horizonDays; i++) {
    const summary = daySummary(cur, place);
    const hits = specialDays(summary).filter((s) => RITUAL_SET.has(s.id));
    if (hits.length > 0) {
      const full = nallaNeramDay(cur, place, basis);
      for (const card of festivalTimingsForDay(full, false)) {
        const prev = out[out.length - 1];
        // Option A: Group consecutive annual Vinayagar Chaturthi midday overlaps under one annual festival card.
        if (
          card.id === 'vinayakaChaturthi' &&
          prev &&
          prev.card.id === 'vinayakaChaturthi' &&
          daysBetween(prev.date, cur) === 1
        ) {
          prev.card = mergeDualVinayagarCards(prev.date, prev.card, cur, card);
          continue;
        }
        out.push({
          date: cur,
          weekday: weekdayOf(cur),
          tamil: full.panchang.tamil,
          card,
        });
      }
    }
    cur = addDays(cur, 1);
  }
  return out;
}
