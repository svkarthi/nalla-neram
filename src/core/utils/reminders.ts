import { AndroidImportance } from 'expo-notifications';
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

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily', {
      name: 'Nalla Neram', importance: AndroidImportance.DEFAULT,
    });
  }
}

export async function allowReminders(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await ensureChannel();
  return (await Notifications.requestPermissionsAsync()).granted;
}

type Reminder = { date: Date; title: string; body: string };

export function planReminders(
  place: Place, birthRashi: number | null, lang: Lang, selectedIds: readonly SpecialId[],
  now = new Date(),
): Reminder[] {
  const activeSet = new Set(selectedIds);
  const today = toLocal(now, place).date;
  const planned: Reminder[] = [];

  for (let offset = 0; offset < 60; offset++) {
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
    if (triggerDate <= now) continue;
    planned.push({
      date: triggerDate,
      title: lang === 'ta' ? 'நல்ல நேரம் — இன்றைய நினைவூட்டல்' : 'Nalla Neram — Today',
      body: parts.join(' · '),
    });
  }
  return planned;
}

// Serialize native changes so an older request cannot recreate alerts after reset.
let pending = Promise.resolve();
export function syncReminders(
  enabled: boolean, place: Place, birthRashi: number | null, lang: Lang, selectedIds: readonly SpecialId[],
) {
  const run = async () => {
    if (Platform.OS === 'web') return;
    if (!enabled) {
      await Notifications.cancelAllScheduledNotificationsAsync();
      return;
    }
    await ensureChannel();
    if (!(await Notifications.getPermissionsAsync()).granted) throw new Error('permission');
    const planned = planReminders(place, birthRashi, lang, selectedIds);
    const remaining = new Map(planned.map(item => [item.date.getTime(), item]));
    for (const request of await Notifications.getAllScheduledNotificationsAsync()) {
      const key = Number(request.content.data?.scheduledAt);
      const item = remaining.get(key);
      if (item && item.title === request.content.title && item.body === request.content.body) {
        remaining.delete(key);
      } else {
        await Notifications.cancelScheduledNotificationAsync(request.identifier);
      }
    }
    for (const { date, title, body } of remaining.values()) {
      await Notifications.scheduleNotificationAsync({
        content: { title, body, data: { scheduledAt: date.getTime() } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'daily' },
      });
    }
  };
  const task = pending.then(run);
  pending = task.catch(() => {});
  return task;
}
