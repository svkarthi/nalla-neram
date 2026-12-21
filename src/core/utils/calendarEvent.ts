import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { addDays, type CivilDate } from '../astro/time';

export type CalendarEventInput = {
  title: string;
  description?: string;
  location: string;
  timezone: string;
  /** Date-based all-day event (YYYY-MM-DD). */
  allDayDate?: CivilDate;
  /** Timed event endpoints (UTC epoch ms — handles overnight & DST cleanly). */
  startMs?: number;
  endMs?: number;
};

const pad = (n: number) => String(n).padStart(2, '0');
const fmtDate = (d: CivilDate) => `${d.y}${pad(d.m)}${pad(d.d)}`;
const fmtUtc = (ms: number) => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};

const esc = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');

/** N3: Generates an RFC 5545 offline `.ics` calendar entry (no profile/birth details). */
export function buildIcsEvent(input: CalendarEventInput, uidSeed = 0): string {
  const stampMs = uidSeed > 0 ? uidSeed : Date.now();
  const dtStamp = fmtUtc(stampMs);
  const uid = `nalla-neram-${stampMs}@svkarthi.github.io`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nalla Neram//Tamil Panchangam//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
  ];

  if (input.allDayDate) {
    lines.push(`DTSTART;VALUE=DATE:${fmtDate(input.allDayDate)}`);
    lines.push(`DTEND;VALUE=DATE:${fmtDate(addDays(input.allDayDate, 1))}`);
  } else if (input.startMs !== undefined && input.endMs !== undefined) {
    lines.push(`DTSTART:${fmtUtc(input.startMs)}`);
    lines.push(`DTEND:${fmtUtc(input.endMs)}`);
  }

  lines.push(`SUMMARY:${esc(input.title)}`);
  lines.push(`LOCATION:${esc(input.location)}`);
  if (input.description) lines.push(`DESCRIPTION:${esc(input.description)}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export type CalendarExportOutcome = 'saved' | 'downloaded' | 'opened' | 'shared' | 'cancelled' | 'error';

/**
 * Opens the native calendar editor directly on Android/iOS (zero READ/WRITE_CALENDAR permissions
 * needed on Android via `Intent.ACTION_INSERT`), falling back to an offline `.ics` file on web
 * or if the native calendar dialog is unavailable.
 */
export async function exportCalendarEvent(input: CalendarEventInput): Promise<CalendarExportOutcome> {
  if (Platform.OS === 'android' || Platform.OS === 'ios') {
    try {
      const Calendar = await import('expo-calendar/legacy');
      const startDate = input.allDayDate
        ? new Date(Date.UTC(input.allDayDate.y, input.allDayDate.m - 1, input.allDayDate.d))
        : input.startMs !== undefined
          ? new Date(input.startMs)
          : new Date();
      const endDate = input.allDayDate
        ? new Date(Date.UTC(input.allDayDate.y, input.allDayDate.m - 1, input.allDayDate.d + 1))
        : input.endMs !== undefined
          ? new Date(input.endMs)
          : new Date(startDate.getTime() + 60 * 60_000);

      const res = await Calendar.createEventInCalendarAsync({
        title: input.title,
        notes: input.description,
        location: input.location,
        timeZone: input.timezone,
        allDay: Boolean(input.allDayDate),
        startDate,
        endDate,
      });

      if (res.action === 'saved') return 'saved';
      if (res.action === 'canceled' || res.action === 'deleted') return 'cancelled';
      // On Android, ACTION_INSERT always returns 'done' regardless of save/cancel.
      return 'opened';
    } catch {
      // Fall back to .ics sharing if the native calendar dialog isn't available (e.g. missing app).
    }
  }

  const ics = buildIcsEvent(input);
  const safeName = `nalla-neram-${input.allDayDate ? fmtDate(input.allDayDate) : Date.now()}.ics`;

  try {
    if (Platform.OS === 'web' && typeof document !== 'undefined' && typeof Blob !== 'undefined') {
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return 'downloaded';
    }

    const file = new File(Paths.cache, safeName);
    file.write(ics);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: 'text/calendar', dialogTitle: input.title });
      // expo-sharing does not report whether the user saved or dismissed the sheet on Android/iOS.
      return 'shared';
    }
    return 'error';
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
    return 'error';
  }
}
