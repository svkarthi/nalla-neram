import type { Bilingual } from '../i18n';
import type { SpecialId } from './specialDays';
import { weekdayOf, type CivilDate } from './time';

export type HolidayKind = 'govt' | 'bank';

export type Holiday = {
  id: string;
  name: Bilingual;
  kind: HolidayKind;
};

/** Anonymous Gregorian algorithm for Easter Sunday (valid for any Gregorian year). */
function easterSunday(year: number): CivilDate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { y: year, m: month, d: day };
}

function shiftDate(date: CivilDate, deltaDays: number): CivilDate {
  const ms = Date.UTC(date.y, date.m - 1, date.d) + deltaDays * 86_400_000;
  const dt = new Date(ms);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

function keyOf(d: CivilDate): string {
  return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
}

/**
 * Movable Tamil Nadu Government holidays whose dates follow the Islamic (Hijri)
 * or lunar calendars not already computed by `specialDays.ts` (2025–2035).
 */
const MOVABLE_TN_HOLIDAYS: Record<string, { id: string; name: Bilingual }> = {
  // 2025
  '2025-03-30': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2025-03-31': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2025-04-10': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2025-06-07': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2025-07-06': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2025-09-05': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  // 2026
  '2026-03-19': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2026-03-21': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2026-03-31': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2026-05-28': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2026-06-26': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2026-08-26': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  // 2027
  '2027-03-10': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2027-04-07': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2027-04-19': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2027-05-17': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2027-06-16': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2027-08-15': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  // 2028
  '2028-02-27': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2028-03-27': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2028-04-08': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2028-05-05': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2028-06-04': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2028-08-03': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  // 2029
  '2029-02-15': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2029-03-16': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2029-03-28': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2029-04-24': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2029-05-24': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2029-07-23': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  // 2030
  '2030-02-05': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2030-04-03': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2030-04-14': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2030-04-16': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2030-05-13': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2030-07-13': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  // 2031
  '2031-01-25': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2031-03-24': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2031-04-03': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2031-04-05': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2031-05-03': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2031-07-02': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  // 2032
  '2032-01-14': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2032-03-12': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2032-03-22': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2032-03-24': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2032-04-21': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2032-06-21': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  // 2033
  '2033-01-03': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  '2033-03-12': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2033-03-31': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2033-04-11': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2033-04-12': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2033-06-10': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  '2033-12-23': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  // 2034
  '2034-03-01': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2034-03-20': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2034-03-31': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2034-04-02': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2034-05-30': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  '2034-12-12': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
  // 2035
  '2035-02-18': { id: 'bakrid', name: { ta: 'பக்ரீத் (ஈதுல் அல்ஹா)', en: 'Bakrid (Id-ul-Azha)' } },
  '2035-03-20': { id: 'muharram', name: { ta: 'மொஹரம்', en: 'Muharram' } },
  '2035-04-08': { id: 'ugadi', name: { ta: 'தெலுங்கு வருடப்பிறப்பு', en: 'Telugu New Year (Ugadi)' } },
  '2035-04-20': { id: 'mahaveer', name: { ta: 'மகாவீரர் ஜெயந்தி', en: 'Mahaveer Jayanthi' } },
  '2035-05-20': { id: 'milad', name: { ta: 'மிலாடி நபி', en: 'Milad-un-Nabi' } },
  '2035-12-01': { id: 'ramzan', name: { ta: 'ரம்ஜான் (ஈதுல் பித்ர்)', en: 'Ramzan (Id-ul-Fitr)' } },
};

const SPECIAL_GOVT_HOLIDAYS: Partial<Record<SpecialId, Bilingual>> = {
  pongal: { ta: 'பொங்கல்', en: 'Pongal' },
  mattuPongal: { ta: 'திருவள்ளுவர் தினம்', en: 'Thiruvalluvar Day' },
  thaiPoosam: { ta: 'தைப்பூசம்', en: 'Thai Poosam' },
  tamilNewYear: { ta: 'தமிழ் புத்தாண்டு & அம்பேத்கர் தினம்', en: 'Tamil New Year & Ambedkar Jayanti' },
  krishnaJayanthi: { ta: 'கிருஷ்ண ஜெயந்தி', en: 'Krishna Jayanthi' },
  saraswatiPooja: { ta: 'ஆயுத பூஜை', en: 'Ayudha Pooja' },
  vijayadashami: { ta: 'விஜயதசமி', en: 'Vijayadashami' },
  deepavali: { ta: 'தீபாவளி', en: 'Deepavali' },
};

/**
 * Returns Tamil Nadu Government and Bank holidays falling on `date`.
 * Pass `specialIds` (from `specialDaysFor`) to include lunar Hindu TN Govt holidays accurately.
 */
export function holidaysOn(date: CivilDate, specialIds: SpecialId[] = []): Holiday[] {
  const out: Holiday[] = [];
  const seen = new Set<string>();
  const add = (id: string, name: Bilingual, kind: HolidayKind) => {
    if (seen.has(id)) return;
    seen.add(id);
    out.push({ id, name, kind });
  };

  // Fixed National & Tamil Nadu Govt holidays
  if (date.m === 1 && date.d === 1) {
    add('newYear', { ta: 'ஆங்கிலப் புத்தாண்டு', en: "New Year's Day" }, 'govt');
  }
  if (date.m === 1 && date.d === 16 && !specialIds.includes('mattuPongal')) {
    add('thiruvalluvar', { ta: 'திருவள்ளுவர் தினம்', en: 'Thiruvalluvar Day' }, 'govt');
  }
  if (date.m === 1 && date.d === 17) {
    add('uzhavar', { ta: 'உழவர் திருநாள்', en: 'Uzhavar Thirunal' }, 'govt');
  }
  if (date.m === 1 && date.d === 26) {
    add('republicDay', { ta: 'குடியரசு தினம்', en: 'Republic Day' }, 'govt');
  }
  if (date.m === 4 && date.d === 1) {
    add('bankClosing', { ta: 'வங்கி கணக்கு முடிப்பு நாள்', en: 'Annual Closing of Bank Accounts' }, 'bank');
  }
  if (date.m === 4 && date.d === 14 && !specialIds.includes('tamilNewYear')) {
    add('ambedkar', { ta: 'தமிழ் புத்தாண்டு & அம்பேத்கர் தினம்', en: 'Tamil New Year & Ambedkar Jayanti' }, 'govt');
  }
  if (date.m === 5 && date.d === 1) {
    add('mayDay', { ta: 'மே தினம் (தொழிலாளர் தினம்)', en: 'May Day' }, 'govt');
  }
  if (date.m === 8 && date.d === 15) {
    add('independenceDay', { ta: 'சுதந்திர தினம்', en: 'Independence Day' }, 'govt');
  }
  if (date.m === 10 && date.d === 2) {
    add('gandhiJayanti', { ta: 'காந்தி ஜெயந்தி', en: 'Gandhi Jayanti' }, 'govt');
  }
  if (date.m === 12 && date.d === 25) {
    add('christmas', { ta: 'கிறிஸ்துமஸ்', en: 'Christmas' }, 'govt');
  }

  // Good Friday (Easter Sunday - 2 days, exact for any year)
  const goodFriday = shiftDate(easterSunday(date.y), -2);
  if (goodFriday.m === date.m && goodFriday.d === date.d) {
    add('goodFriday', { ta: 'புனித வெள்ளி', en: 'Good Friday' }, 'govt');
  }

  // Movable Islamic / Ugadi / Mahaveer TN Govt holidays
  const movable = MOVABLE_TN_HOLIDAYS[keyOf(date)];
  if (movable) {
    add(movable.id, movable.name, 'govt');
  }

  // Astronomically computed Hindu TN Govt holidays
  for (const id of specialIds) {
    const label = SPECIAL_GOVT_HOLIDAYS[id];
    if (label) {
      add(id, label, 'govt');
    } else if (id === 'vinayakaChaturthi' && (date.m === 8 || date.m === 9)) {
      add('vinayakaChaturthiHoliday', { ta: 'விநாயகர் சதுர்த்தி', en: 'Vinayaka Chaturthi' }, 'govt');
    }
  }

  // 2nd & 4th Saturday Bank Holiday (RBI rule across India / Tamil Nadu)
  const wd = weekdayOf(date);
  if (wd === 6) {
    const nthSat = Math.ceil(date.d / 7);
    if (nthSat === 2 || nthSat === 4) {
      add(
        nthSat === 2 ? 'bankSat2' : 'bankSat4',
        nthSat === 2
          ? { ta: 'வங்கி விடுமுறை (2வது சனி)', en: 'Bank Holiday (2nd Saturday)' }
          : { ta: 'வங்கி விடுமுறை (4வது சனி)', en: 'Bank Holiday (4th Saturday)' },
        'bank',
      );
    }
  }

  return out;
}

export const HOLIDAY_KIND_LABEL: Record<HolidayKind, Bilingual> = {
  govt: { ta: 'அரசு விடுமுறை', en: 'TN Govt Holiday' },
  bank: { ta: 'வங்கி விடுமுறை', en: 'Bank Holiday' },
};

/** Formats a holiday badge without repeating the kind label when the holiday name already contains it. */
export function formatHolidayBadge(h: Holiday, tr: (b: Bilingual) => string): string {
  const name = tr(h.name);
  const kind = tr(HOLIDAY_KIND_LABEL[h.kind]);
  return name.toLowerCase().includes(kind.toLowerCase()) ? name : `${name} · ${kind}`;
}
