import { GREGORIAN_MONTHS } from '../../../core/astro/names';
import { placeById } from '../../../core/astro/places';
import { addDays, formatClock, localInstant, toLocal, type CivilDate } from '../../../core/astro/time';
import type { Lang } from '../../../core/i18n';
import type { VastuBasis } from './tradition';

export type VastuEvent = { city: string; date: CivilDate; basis: VastuBasis; pooja: number; end: number };
export type Lead = 'day' | 'hour' | 'both';
export type VastuBooking = VastuEvent & { lead: Lead };
// Keep at least half of the 60 scheduled slots available for regular alerts.
export const VASTU_ALERT_LIMIT = 30;

export function eventId({ city, date }: VastuEvent) {
  return `vastu:${city}:${date.y}-${date.m}-${date.d}`;
}

export function alertTimes(event: VastuEvent) {
  const place = placeById(event.city);
  const start = Math.floor(event.pooja / 60000) * 60000;
  const { date, minutes } = toLocal(new Date(start), place);
  return {
    day: +localInstant(addDays(date, -1), minutes, place),
    hour: start - 3600000,
  };
}

export function pendingBookings(bookings: readonly VastuBooking[], now: number) {
  return bookings.flatMap(booking => {
    const times = alertTimes(booking);
    const day = booking.lead !== 'hour' && times.day > now;
    const hour = booking.lead !== 'day' && times.hour > now;
    if (!day && !hour) return [];
    const lead: Lead = day && hour ? 'both' : day ? 'day' : 'hour';
    return [lead === booking.lead ? booking : { ...booking, lead }];
  });
}

export function eventLabel(event: VastuEvent, lang: Lang) {
  const place = placeById(event.city);
  const start = new Date(event.pooja);
  const { date } = toLocal(start, place);
  return `${place.name[lang]} · ${date.d} ${GREGORIAN_MONTHS[date.m - 1][lang]} ${date.y} · ${formatClock(start, place)} – ${formatClock(new Date(event.end), place)}`;
}

export function planVastuReminders(bookings: readonly VastuBooking[], lang: Lang, now: number) {
  return bookings.flatMap(booking => {
    const times = alertTimes(booking);
    return (['day', 'hour'] as const).flatMap(lead => {
      if (times[lead] <= now || (booking.lead !== 'both' && booking.lead !== lead)) return [];
      const title = lead === 'day'
        ? (lang === 'ta' ? 'நாளை பூமி பூஜை' : 'Bhoomi Pooja tomorrow')
        : (lang === 'ta' ? 'ஒரு மணி நேரத்தில் பூமி பூஜை' : 'Bhoomi Pooja in one hour');
      return [{ key: eventId(booking) + ':' + lead, date: new Date(times[lead]), title, body: eventLabel(booking, lang) }];
    });
  });
}
