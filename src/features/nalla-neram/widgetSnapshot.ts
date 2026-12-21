import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import { TAMIL_MONTHS, TAMIL_YEARS } from '@core/astro/names';
import type { Place } from '@core/astro/sunrise';
import { addDays, formatClockRange, toLocal, type CivilDate } from '@core/astro/time';
import type { Lang } from '@core/i18n';

import { nallaNeramDay, type DayPartBasis } from './logic';

export const WIDGET_SNAPSHOT_KEY = 'nalla-neram.widget-snapshot.v1';

export type WidgetDayEntry = {
  /** ISO civil date YYYY-MM-DD in the selected city. */
  dateKey: string;
  tamilDate: string;
  morning: string;
  evening: string;
  rahu: string;
  karinaal: boolean;
};

export type WidgetSnapshot = {
  generatedAt: number;
  expiresAt: number;
  placeId: string;
  placeName: string;
  /** IANA timezone of the selected city so native widgets roll over in the city's clock, not the device's. */
  timeZone: string;
  language: Lang;
  basis: DayPartBasis;
  /** Localized UI labels so the Android/iOS widget follows the user's selected language. */
  labels: {
    title: string;
    nallaNeram: string;
    rahu: string;
    karinaal: string;
    syncPrompt: string;
    refreshPrompt: string;
  };
  /** Dated multi-day cache for offline midnight rollover (no family/private data). */
  days: WidgetDayEntry[];
};

const pad = (n: number) => String(n).padStart(2, '0');
export const dateKeyOf = (d: CivilDate) => `${d.y}-${pad(d.m)}-${pad(d.d)}`;

/**
 * N1: Generates an offline multi-day widget snapshot from the exact shared timing logic
 * (no fixed weekday tables, no family/profile details).
 */
export function buildWidgetSnapshot(
  place: Place,
  language: Lang,
  basis: DayPartBasis,
  nowMs = Date.now(),
  numDays = 7,
): WidgetSnapshot {
  const startDate = toLocal(new Date(nowMs), place).date;
  const days: WidgetDayEntry[] = [];
  for (let i = 0; i < numDays; i++) {
    const d = addDays(startDate, i);
    const full = nallaNeramDay(d, place, basis);
    const t = full.panchang.tamil;
    days.push({
      dateKey: dateKeyOf(d),
      tamilDate: `${TAMIL_YEARS[t.yearIndex][language]} · ${TAMIL_MONTHS[t.month][language]} ${t.day}`,
      morning: full.calendarNallaNeram.morning ? formatClockRange(full.calendarNallaNeram.morning, place) : '—',
      evening: full.calendarNallaNeram.evening ? formatClockRange(full.calendarNallaNeram.evening, place) : '—',
      rahu: formatClockRange(full.rahu, place),
      karinaal: full.specials.some((s) => s.id === 'karinaal'),
    });
  }
  return {
    generatedAt: nowMs,
    expiresAt: nowMs + numDays * 24 * 3_600_000,
    placeId: place.id,
    placeName: place.name[language],
    timeZone: place.timeZone ?? 'UTC',
    language,
    basis,
    labels: language === 'ta'
      ? {
          title: 'நல்ல நேரம்',
          nallaNeram: 'நல்ல நேரம்',
          rahu: 'ராகு காலம்',
          karinaal: 'கரிநாள்',
          syncPrompt: 'புதுப்பிக்க செயலியைத் திறக்கவும்',
          refreshPrompt: 'தட்டிப் புதுப்பிக்கவும்',
        }
      : {
          title: 'Nalla Neram',
          nallaNeram: 'Nalla Neram',
          rahu: 'Rahu Kalam',
          karinaal: 'Karinaal',
          syncPrompt: 'Open app to sync',
          refreshPrompt: 'Tap to refresh',
        },
    days,
  };
}

export function resolveWidgetDay(snapshot: WidgetSnapshot | null, nowMs: number, place: Place): {
  entry: WidgetDayEntry | null;
  expired: boolean;
} {
  if (!snapshot || snapshot.days.length === 0) return { entry: null, expired: true };
  const todayKey = dateKeyOf(toLocal(new Date(nowMs), place).date);
  const match = snapshot.days.find((d) => d.dateKey === todayKey);
  if (match) return { entry: match, expired: false };
  return { entry: snapshot.days[snapshot.days.length - 1], expired: true };
}

export async function syncWidgetSnapshot(place: Place, language: Lang, basis: DayPartBasis): Promise<WidgetSnapshot> {
  const snapshot = buildWidgetSnapshot(place, language, basis);
  try {
    await AsyncStorage.setItem(WIDGET_SNAPSHOT_KEY, JSON.stringify(snapshot));
    if (Platform.OS === 'android') {
      NativeModules.NallaNeramWidget?.refresh?.();
    }
  } catch {
    // Non-fatal on restricted storage environments.
  }
  return snapshot;
}
