import { pendingBookings, planVastuReminders } from '../src/features/vastu/utils/reminders';
import { placeById } from '../src/core/astro/places';
import { formatClock, localInstant, toLocal } from '../src/core/astro/time';
import { planReminders, syncReminders } from '../src/core/utils/reminders';
import { nallaNeramDay } from '../src/features/nalla-neram/logic';
import { upcoming } from '../src/features/nalla-neram/upcoming';
import * as Notifications from 'expo-notifications';

jest.mock('expo-notifications', () => ({
  cancelAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  scheduleNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const place = placeById('newyork');
const date = { y: 2026, m: 3, d: 1 };
const morning = { minutes: 420, rahu: true, basis: 'fixed' as const };

it('keeps 7 AM across DST, includes today and merges observances with daily alerts', () => {
  const reminders = planReminders(place, null, 'en', ['pournami'], localInstant(date, 360, place), morning);
  expect(reminders).toHaveLength(60);
  expect(reminders.every(r => formatClock(r.date, place) === '7:00 AM')).toBe(true);
  expect(reminders[0].date.getUTCHours()).toBe(12);
  expect(reminders[8].date.getUTCHours()).toBe(11);
  expect(reminders[0].body).toContain('Rahu Kalam');
  expect(reminders.some(r => r.body.includes('Pournami'))).toBe(true);
});

it('skips past alerts and respects the selected language and content', () => {
  const reminders = planReminders(place, null, 'ta', [], localInstant(date, 600, place), { ...morning, rahu: false });
  expect(reminders).toHaveLength(60);
  expect(toLocal(reminders[0].date, place).date.d).toBe(2);
  expect(reminders[0].title).toContain('நல்ல நேரம்');
  expect(reminders[0].body).not.toContain('ராகு');
});

it('reconciles old requests and cancels all after queued changes', async () => {
  const first = syncReminders(false, place, null, 'en', [], morning);
  const reset = syncReminders(false, place, null, 'ta', []);
  await Promise.all([first, reset]);
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled();
  expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
});

it('finds the next morning across year end, plus an upcoming observance', () => {
  const day = nallaNeramDay({ y: 2026, m: 12, d: 31 }, place);
  const result = upcoming(day, { birthRashi: null, birthNakshatra: null });
  const tomorrow = result.windows.find(w => w.start > day.panchang.sunset.getTime());
  expect(toLocal(new Date(tomorrow!.start), place).date).toEqual({ y: 2027, m: 1, d: 1 });
  expect(result.observance).toBeDefined();
});

it('keeps the prior local clock time across DST and drops elapsed Vastu alerts', () => {
  const pooja = +localInstant({ y: 2026, m: 3, d: 8 }, 540, place);
  const booking = { city: place.id, date: { y: 2026, m: 3, d: 8 }, basis: 'fixed' as const,
    pooja, end: pooja + 2160000, lead: 'both' as const };
  const alerts = planVastuReminders([booking], 'en', pooja - 86400000);
  expect(alerts.map(alert => pooja - +alert.date)).toEqual([23 * 3600000, 3600000]);
  expect(alerts[0].body).toContain('New York');
  expect(pendingBookings([booking], +alerts[0].date)[0].lead).toBe('hour');
  expect(planVastuReminders([booking], 'ta', +alerts[0].date)[0].title).toContain('பூமி பூஜை');
  expect(pendingBookings([booking], +alerts[1].date)).toEqual([]);
});

it('preserves simultaneous Vastu and morning alerts and reconciles them independently', async () => {
  const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
  schedule.mockClear();
  const pooja = +planReminders(place, null, 'en', [], new Date(), morning)[2].date + 3600000;
  const booking = { city: place.id, date: toLocal(new Date(pooja), place).date, basis: 'sunrise' as const,
    pooja, end: pooja + 2160000, lead: 'hour' as const };
  await syncReminders(false, place, null, 'en', [], morning, [booking]);
  expect(schedule).toHaveBeenCalledTimes(60);
  const requests = schedule.mock.calls.map(([req], index) => ({ ...req, identifier: String(index) }));
  expect(requests.filter(req => req.content.data?.scheduledAt === pooja - 3600000)).toHaveLength(2);
  const scheduled = jest.mocked(Notifications.getAllScheduledNotificationsAsync);
  scheduled.mockResolvedValueOnce(requests as Notifications.NotificationRequest[]);
  schedule.mockClear();
  await syncReminders(false, placeById('chennai'), null, 'en', [], undefined, [booking]);
  expect(schedule).not.toHaveBeenCalled();
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('0');
  scheduled.mockResolvedValueOnce(requests as Notifications.NotificationRequest[]);
  await syncReminders(false, place, null, 'en', [], morning, []);
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('0');
  expect(schedule).toHaveBeenCalledTimes(1);
});
