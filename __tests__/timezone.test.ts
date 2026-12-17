import { placeById } from '../src/core/astro/places';
import { formatClock, localInstant, offsetAt, toLocal } from '../src/core/astro/time';
import { nallaNeramDay } from '../src/features/nalla-neram/logic';

it.each([
  ['london', 0, 60], ['newyork', -300, -240], ['sydney', 660, 600], ['chennai', 330, 330],
] as const)('uses seasonal offsets in %s', (id, january, july) => {
  const place = placeById(id);
  expect(offsetAt(new Date('2026-01-15T12:00Z'), place)).toBe(january);
  expect(offsetAt(new Date('2026-07-15T12:00Z'), place)).toBe(july);
});

it('resolves wall time across daylight changes independently of device zone', () => {
  const place = placeById('newyork');
  const date = { y: 2026, m: 3, d: 8 };
  expect(localInstant(date, 90, place).toISOString()).toBe('2026-03-08T06:30:00.000Z');
  expect(localInstant(date, 210, place).toISOString()).toBe('2026-03-08T07:30:00.000Z');
  expect(localInstant({ ...date, m: 11, d: 1 }, 90, place).getUTCHours()).toBe(5);
  expect(toLocal(new Date('2026-07-02T04:30Z'), place).date.d).toBe(2);
  const sunday = nallaNeramDay(date, place, 'fixed');
  expect(formatClock(new Date(sunday.rahu.start), place)).toBe('4:30 PM');
});
