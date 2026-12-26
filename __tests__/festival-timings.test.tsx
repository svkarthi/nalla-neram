import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Provider } from 'react-redux';

import '@core/i18n';
import { intersectIntervals } from '../src/core/astro/intervals';
import { daySummary, tithiIndexAt } from '../src/core/astro/panchang';
import { DEFAULT_PLACE_ID, placeById } from '../src/core/astro/places';
import { specialDays } from '../src/core/astro/specialDays';
import { addDays, formatClock, localInstant } from '../src/core/astro/time';
import profileReducer from '../src/core/store/profileSlice';
import settingsReducer from '../src/core/store/settingsSlice';
import {
  festivalTimingsForDay,
  formatFestivalRange,
  isAnnualVinayagarChaturthi,
  tithiIntervalsInDay,
  upcomingFestivalTimings,
} from '../src/features/nalla-neram/festivalTimings';
import { nallaNeramDay } from '../src/features/nalla-neram/logic';
import NallaNeramScreen from '../src/features/nalla-neram/screens/NallaNeramScreen';
import padhigamReducer from '../src/features/padhigam/store/padhigamSlice';
import compassReducer from '../src/features/vastu/store/compassSlice';
import planReducer from '../src/features/vastu/store/planSlice';

const CHENNAI = placeById(DEFAULT_PLACE_ID);
const trTa = (b: { ta: string; en: string }) => b.ta;

const makeStore = () =>
  configureStore({
    reducer: {
      profile: profileReducer,
      settings: settingsReducer,
      padhigam: padhigamReducer,
      compass: compassReducer,
      plan: planReducer,
    },
  });

describe('Festival Auspicious Ritual Timings — Thirukanitha rules', () => {
  it('Akshaya Tritiya separates Pooja and Gold Purchase strictly inside active Tritiya (2026-04-19)', () => {
    const day = nallaNeramDay({ y: 2026, m: 4, d: 19 }, CHENNAI);
    const tritiya = tithiIntervalsInDay(day.panchang.tithi, +day.panchang.sunrise, +day.panchang.nextSunrise, 2);
    expect(tritiya).toHaveLength(1);
    expect(formatClock(tritiya[0].start, CHENNAI)).toBe('10:50 AM');

    const card = festivalTimingsForDay(day).find((c) => c.id === 'akshayaTritiya')!;
    expect(card).toBeTruthy();

    const pooja = card.slots.find((s) => s.label.en.includes('Pooja'))!;
    const purchase = card.slots.filter((s) => s.label.en.includes('purchase'));
    expect(pooja).toBeTruthy();
    expect(purchase.length).toBeGreaterThanOrEqual(1);

    // Every Akshaya Tritiya slot must begin at or after Tritiya starts (10:50 AM), never earlier!
    for (const s of card.slots) {
      expect(s.window.start).toBeGreaterThanOrEqual(tritiya[0].start);
      expect(s.window.end).toBeLessThanOrEqual(tritiya[0].end);
    }
    // Purchase slots must exclude Rahu Kalam and Yamagandam
    for (const s of purchase) {
      expect(intersectIntervals([s.window], [day.rahu, day.yama])).toEqual([]);
    }
  });

  it('Krishna Jayanthi separates Ashtami Nishitha Pooja (with next-day date) from optional evening worship', () => {
    const date = { y: 2026, m: 9, d: 4 };
    const day = nallaNeramDay(date, CHENNAI);
    const card = festivalTimingsForDay(day).find((c) => c.id === 'krishnaJayanthi')!;
    expect(card).toBeTruthy();

    const nishithaSlot = card.slots.find((s) => s.label.en.includes('Nishitha'))!;
    const eveningSlot = card.slots.find((s) => s.label.en.includes('evening'))!;
    expect(nishithaSlot).toBeTruthy();
    expect(eveningSlot).toBeTruthy();
    expect(eveningSlot.isGeneral).toBe(true);

    // Midpoint of Nishitha slot must be in Ashtami (tithi 22) and end after midnight on Sep 5
    const mid = new Date((nishithaSlot.window.start + nishithaSlot.window.end) / 2);
    expect(tithiIndexAt(mid)).toBe(22);
    const formatted = formatFestivalRange(nishithaSlot.window, date, CHENNAI, trTa, 'மறுநாள்');
    expect(formatted).toContain('மறுநாள், 5 செப்டம்பர்');
  });

  it.each([
    ['sydney', { y: 2026, m: 9, d: 14 }, '14 Sep'],
    ['chennai', { y: 2033, m: 8, d: 28 }, '28 Aug'],
  ] as const)('formats both Vinayagar dates relative to the selected day in %s', (city, first, firstLabel) => {
    const place = placeById(city);
    const second = addDays(first, 1);
    const card = festivalTimingsForDay(nallaNeramDay(second, place)).find((c) => c.id === 'vinayakaChaturthi')!;
    const earlier = formatFestivalRange(card.slots[0].window, second, place, (b) => b.en, 'next day');
    expect(earlier).toContain(firstLabel);
    expect(earlier).not.toContain('next day');
    expect(formatFestivalRange(card.slots[0].window, second, place, trTa, 'மறுநாள்')).not.toContain('மறுநாள்');
    expect(formatFestivalRange(card.slots[1].window, first, place, trTa, 'மறுநாள்')).toContain('மறுநாள்');
  });

  it('Vinayagar Chaturthi computes Madhyahna ∩ Chaturthi only on annual Aavani Chaturthi, not monthly ones', () => {
    // Annual Vinayagar Chaturthi 2026 (Sep 14) & 2027 (Sep 4 — Chaturthi ends 12:26 PM inside Madhyahna!)
    const g2026 = nallaNeramDay({ y: 2026, m: 9, d: 14 }, CHENNAI);
    expect(isAnnualVinayagarChaturthi(g2026)).toBe(true);
    const card2026 = festivalTimingsForDay(g2026).find((c) => c.id === 'vinayakaChaturthi')!;
    expect(card2026.slots[0].label.en).toContain('Madhyahna');

    const g2027 = nallaNeramDay({ y: 2027, m: 9, d: 4 }, CHENNAI);
    expect(isAnnualVinayagarChaturthi(g2027)).toBe(true);
    const card2027 = festivalTimingsForDay(g2027).find((c) => c.id === 'vinayakaChaturthi')!;
    // Must clamp strictly at Chaturthi end (12:26 PM), not extend to 1:18 PM
    expect(formatClock(card2027.slots[0].window.end, CHENNAI)).toBe('12:26 PM');

    // Monthly Valarpirai Chaturthi (Jan 22, 2026) must NOT produce the annual installation card
    const monthly = nallaNeramDay({ y: 2026, m: 1, d: 22 }, CHENNAI);
    expect(isAnnualVinayagarChaturthi(monthly)).toBe(false);
    expect(festivalTimingsForDay(monthly).find((c) => c.id === 'vinayakaChaturthi')).toBeUndefined();
  });

  it('Amavasai Tharpanam stays strictly inside Amavasai tithi and Mahalaya separates Shraddha windows', () => {
    const mahalaya = nallaNeramDay({ y: 2026, m: 10, d: 10 }, CHENNAI);
    const amavasai = tithiIntervalsInDay(mahalaya.panchang.tithi, +mahalaya.panchang.sunrise, +mahalaya.panchang.nextSunrise, 29);
    const card = festivalTimingsForDay(mahalaya).find((c) => c.id === 'mahalayaAmavasai')!;
    expect(card).toBeTruthy();

    expect(card.slots.some((s) => s.label.en.includes('Tharpanam'))).toBe(true);
    expect(card.slots.some((s) => s.label.en.includes('Kutup'))).toBe(true);
    expect(card.slots.some((s) => s.label.en.includes('Aparahna'))).toBe(true);
    for (const s of card.slots) {
      expect(s.window.start).toBeGreaterThanOrEqual(amavasai[0].start);
      expect(s.window.end).toBeLessThanOrEqual(amavasai[0].end);
    }
  });

  it('Deepavali puts Lakshmi Pooja on same evening (2026) and next evening with next-day date (2027)', () => {
    const d2026Date = { y: 2026, m: 11, d: 8 };
    const card2026 = festivalTimingsForDay(nallaNeramDay(d2026Date, CHENNAI)).find((c) => c.id === 'deepavali')!;
    expect(card2026.slots[0].label.ta).toContain('கங்கா ஸ்நானம்');
    const lakshmi2026 = card2026.slots.find((s) => s.label.en.includes('Lakshmi Pooja'))!;
    expect(formatFestivalRange(lakshmi2026.window, d2026Date, CHENNAI, trTa, 'மறுநாள்')).not.toContain('மறுநாள்');

    const d2027Date = { y: 2027, m: 10, d: 28 };
    const card2027 = festivalTimingsForDay(nallaNeramDay(d2027Date, CHENNAI)).find((c) => c.id === 'deepavali')!;
    const lakshmi2027 = card2027.slots.find((s) => s.label.en.includes('Lakshmi Pooja'))!;
    const formatted2027 = formatFestivalRange(lakshmi2027.window, d2027Date, CHENNAI, trTa, 'மறுநாள்');
    expect(formatted2027).toContain('மறுநாள், 29 அக்டோபர்');
    expect(formatClock(lakshmi2027.window.end, CHENNAI)).toBe('7:06 PM');
  });

  it('Labels Pongal honestly as General Nalla Neram (never overlapping Rahu/Yama), marks Shivaratri next-day dates, and separates Karthigai home lamp lighting', () => {
    const pongalDay = nallaNeramDay({ y: 2027, m: 1, d: 15 }, CHENNAI);
    const pongal = festivalTimingsForDay(pongalDay).find((c) => c.id === 'pongal')!;
    expect(pongal.heading.ta).toContain('பொதுவான நல்ல நேரம்');
    for (const s of pongal.slots) {
      expect(s.isGeneral).toBe(true);
      expect(intersectIntervals([s.window], [pongalDay.rahu, pongalDay.yama])).toEqual([]);
    }

    const shivDate = { y: 2027, m: 3, d: 6 };
    const shiv = festivalTimingsForDay(nallaNeramDay(shivDate, CHENNAI)).find((c) => c.id === 'mahaShivaratri')!;
    expect(shiv.slots).toHaveLength(5);
    expect(formatFestivalRange(shiv.slots[4].window, shivDate, CHENNAI, trTa, 'மறுநாள்')).toContain('மறுநாள், 7 மார்ச்');

    const kd = festivalTimingsForDay(nallaNeramDay({ y: 2026, m: 11, d: 24 }, CHENNAI)).find((c) => c.id === 'karthigaiDeepam')!;
    expect(kd.heading.ta).toContain('வீட்டில் தீபம் ஏற்றும் நேரம்');
    expect(kd.heading.en).toContain('Home Lamp Lighting');
  });

  it.each(['chennai', 'london', 'sydney'] as const)(
    'produces complete, non-duplicated annual festivals for 2026–2035 in %s',
    (city) => {
      const place = placeById(city);
      const mustAppearOnce = [
        'pongal',
        'mattuPongal',
        'tamilNewYear',
        'akshayaTritiya',
        'aadiPerukku',
        'krishnaJayanthi',
        'saraswatiPooja',
        'vijayadashami',
        'deepavali',
        'karthigaiDeepam',
        'mahaShivaratri',
        'mahalayaAmavasai',
      ] as const;

      for (let y = 2026; y <= 2035; y++) {
        const counts = new Map<string, number>();
        for (let d = { y, m: 1, d: 1 }; d.y === y; d = addDays(d, 1)) {
          const s = daySummary(d, place);
          for (const sp of specialDays(s)) {
            counts.set(sp.id, (counts.get(sp.id) ?? 0) + 1);
          }
        }
        for (const id of mustAppearOnce) {
          expect({ city, y, id, count: counts.get(id) ?? 0 }).toEqual({ city, y, id, count: 1 });
        }
        // Thai & Aadi Amavasai occur at least once (2x only in rare 2-New-Moon solar months)
        expect(counts.get('thaiAmavasai') ?? 0).toBeGreaterThanOrEqual(1);
        expect(counts.get('aadiAmavasai') ?? 0).toBeGreaterThanOrEqual(1);
      }
    },
    60_000,
  );

  it('opens the upcoming festival timings sheet from NallaNeramScreen with annual-only Vinayagar Chaturthi', async () => {
    const upcoming = upcomingFestivalTimings({ y: 2026, m: 12, d: 20 }, CHENNAI);
    expect(upcoming.filter((u) => u.card.id === 'vinayakaChaturthi')).toHaveLength(1);

    const store = makeStore();
    await render(
      <Provider store={store}>
        <NallaNeramScreen />
      </Provider>,
    );

    await fireEvent.press(screen.getByText('திருவிழா நேரம்'));
    expect(screen.getByText('வரவிருக்கும் திருவிழா உகந்த நேரங்கள்')).toBeTruthy();
    expect(screen.getAllByText('பொங்கல் வைக்க பொதுவான நல்ல நேரம்').length).toBeGreaterThanOrEqual(1);
  }, 30_000);

  it('keeps Chennai Navarathri Gowri suggestions within the labeled part of the day', () => {
    const date = { y: 2027, m: 10, d: 3 };
    const day = nallaNeramDay(date, CHENNAI);
    const card = festivalTimingsForDay(day).find(c => c.id === 'navarathri')!;
    const noon = +localInstant(date, 720, CHENNAI);
    expect(card.slots).toHaveLength(2);
    for (const { label, window } of card.slots) {
      expect(label.en).toMatch(/^Morning /);
      expect(window.end).toBeLessThanOrEqual(noon);
      expect(intersectIntervals([window], [day.rahu, day.yama])).toEqual([]);
    }
  });

  it('opens a dated Thai Amavasai festival card and labels the daytime-only case', async () => {
    const date = { y: 2029, m: 2, d: 12 };
    await render(
      <Provider store={makeStore()}>
        <NallaNeramScreen route={{ params: { date, festival: 'thaiAmavasai' } }} />
      </Provider>,
    );
    expect(screen.getAllByText('பகல் அமாவாசை திதி நேரம்').length).toBeGreaterThan(1);
    expect(screen.queryByText('தர்ப்பணம் செய்ய உகந்த நேரம் (அமாவாசை)')).toBeNull();
    expect(screen.getByText('வரும் தேதிகள்')).toBeTruthy();
  });

  it('preserves pre-solar-noon midday slots in western-edge timezones and titles afternoon-only Akshaya Tritiya honestly', () => {
    const kl = placeById('kualalumpur');
    const klDay = nallaNeramDay({ y: 2032, m: 1, d: 15 }, kl, 'sun');
    const pongal = festivalTimingsForDay(klDay).find((c) => c.id === 'pongal')!;
    expect(pongal).toBeTruthy();
    expect(pongal.slots).toHaveLength(1);
    expect(pongal.slots[0].label.en).toBe('Midday General Nalla Neram');
    expect(intersectIntervals([pongal.slots[0].window], [klDay.rahu, klDay.yama])).toEqual([]);

    const london = placeById('london');
    const lonDay = nallaNeramDay({ y: 2034, m: 4, d: 20 }, london, 'sun');
    const akshaya = festivalTimingsForDay(lonDay).find((c) => c.id === 'akshayaTritiya')!;
    expect(akshaya).toBeTruthy();
    expect(akshaya.heading.en).toBe('Gold Purchase Timings (in Tritiya)');
    expect(akshaya.slots.every((s) => s.label.en.toLowerCase().includes('purchase'))).toBe(true);
  });

  it('labels Sankashti as a suggested worship period on NallaNeramScreen DayTimes as well', async () => {
    await render(
      <Provider store={makeStore()}>
        <NallaNeramScreen route={{ params: { date: { y: 2026, m: 12, d: 26 } } }} />
      </Provider>,
    );
    expect(screen.getByText(/வழிபாட்டுக்கான பரிந்துரை ·/)).toBeTruthy();
  });
});
