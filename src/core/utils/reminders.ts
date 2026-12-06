import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { chandrashtamaRashi } from '../astro/dayExtras';
import { RASHIS, SPECIAL_DAYS } from '../astro/names';
import { daySummary, moonRashiAt } from '../astro/panchang';
import { specialDays, type SpecialId } from '../astro/specialDays';
import type { Place } from '../astro/sunrise';
import { addDays, julianDay, toLocal } from '../astro/time';
import type { Lang } from '../i18n';

/** Observance days users can individually book reminders for. */
export const REMINDABLE_SPECIALS: SpecialId[] = [
  'pournami',
  'amavasai',
  'pradosham',
  'ekadashi',
  'shashti',
  'sankashti',
  'vinayakaChaturthi',
  'karthigai',
  'thaiPoosam',
  'mahaShivaratri',
  'panguniUthiram',
  'karthigaiDeepam',
];

const DEFAULT_REMIND_SPECIALS: SpecialId[] = [
  'pournami',
  'amavasai',
  'pradosham',
  'ekadashi',
  'shashti',
  'sankashti',
  'vinayakaChaturthi',
  'karthigai',
];

/**
 * Schedules offline morning notifications (45 min after local sunrise) for the
 * user's selected Viratham / observance days and (if birthRashi is set) personal
 * Chandrashtamam days over the next 60 days.
 */
export async function syncReminders(
  enabled: boolean,
  place: Place,
  birthRashi: number | null,
  lang: Lang,
  selectedIds?: readonly SpecialId[],
): Promise<{ ok: boolean; count: number; webOnly?: boolean }> {
  if (Platform.OS === 'web') {
    return { ok: true, count: 0, webOnly: true };
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled) return { ok: true, count: 0 };

  const activeSet = new Set<SpecialId>(
    selectedIds && selectedIds.length > 0 ? selectedIds : DEFAULT_REMIND_SPECIALS,
  );

  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return { ok: false, count: 0 };

  const today = toLocal(new Date(), place.utcOffsetMin).date;
  const nowMs = Date.now();
  let count = 0;

  for (let offset = 1; offset <= 60; offset++) {
    const date = addDays(today, offset);
    const summary = daySummary(date, place);
    const specials = specialDays(summary).filter((s) => activeSet.has(s.id));
    const noonJd = julianDay(new Date((summary.sunrise.getTime() + summary.sunset.getTime()) / 2));
    const isChandrashtama = birthRashi !== null && chandrashtamaRashi(moonRashiAt(noonJd)) === birthRashi;

    if (specials.length === 0 && !isChandrashtama) continue;

    const parts: string[] = [];
    if (specials.length > 0) parts.push(specials.map((s) => SPECIAL_DAYS[s.id][lang]).join(', '));
    if (isChandrashtama && birthRashi !== null) {
      parts.push(
        lang === 'ta'
          ? `${RASHIS[birthRashi].ta} ராசிக்கு சந்திராஷ்டமம்`
          : `Chandrashtamam for ${RASHIS[birthRashi].en}`,
      );
    }

    const triggerDate = new Date(summary.sunrise.getTime() + 45 * 60_000);
    if (triggerDate.getTime() <= nowMs) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: lang === 'ta' ? 'நல்ல நேரம் — இன்றைய நினைவூட்டல்' : 'Nalla Neram — Today',
        body: parts.join(' · '),
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate },
    });
    count += 1;
  }
  return { ok: true, count };
}
