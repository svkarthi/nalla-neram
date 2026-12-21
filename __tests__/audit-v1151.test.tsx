import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';
import { Provider } from 'react-redux';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

import '../src/core/i18n';
import * as panchangMod from '../src/core/astro/panchang';
import { findStarAnniversaries, findThithiAnniversaries } from '../src/core/astro/anniversary';
import { placeById } from '../src/core/astro/places';
import { localInstant, toLocal } from '../src/core/astro/time';
import { placeMatchesQuery } from '../src/core/components/PlacePicker';
import SaveForSheet from '../src/core/components/SaveForSheet';
import profileReducer, {
  addFamilyMember,
  removeFamilyMember,
  restoreFamilyMember,
  setPersonalProfile,
} from '../src/core/store/profileSlice';
import settingsReducer from '../src/core/store/settingsSlice';
import { darkPalette, lightPalette } from '../src/core/theme';
import { festivalTimingsForDay, upcomingFestivalTimings } from '../src/features/nalla-neram/festivalTimings';
import { nallaNeramDay, statusAt } from '../src/features/nalla-neram/logic';

const makeStore = () =>
  configureStore({
    reducer: {
      profile: profileReducer,
      settings: settingsReducer,
    },
  });

describe('FINAL_RELEASE_AUDIT v1.15.1 regressions', () => {
  it('#1: preserves personal profile independently when deleting the last member with identical values', () => {
    const store = makeStore();
    store.dispatch(setPersonalProfile({ birthNakshatra: 0, birthRashi: 0, activate: true }));
    store.dispatch(addFamilyMember({ id: 'amma', name: 'Amma', birthNakshatra: 0, birthRashi: 0, activate: true }));
    const savedAmma = store.getState().profile.members![0];

    store.dispatch(removeFamilyMember('amma'));
    expect(store.getState().profile.activeMemberId).toBeNull();
    expect(store.getState().profile.personal).toEqual({ birthNakshatra: 0, birthRashi: 0 });
    expect(store.getState().profile.birthNakshatra).toBe(0);
    expect(store.getState().profile.birthRashi).toBe(0);

    // Undo restores Amma without losing Me.
    store.dispatch(restoreFamilyMember({ member: savedAmma, index: 0, activate: true }));
    expect(store.getState().profile.personal).toEqual({ birthNakshatra: 0, birthRashi: 0 });
    expect(store.getState().profile.members).toHaveLength(1);
  });

  it('#1: handles star-only matching personal profile and absent personal profile cleanly', () => {
    const s1 = makeStore();
    s1.dispatch(setPersonalProfile({ birthNakshatra: 0, birthRashi: null, activate: true }));
    s1.dispatch(addFamilyMember({ id: 'm1', name: 'Amma', birthNakshatra: 0, birthRashi: null, activate: true }));
    s1.dispatch(removeFamilyMember('m1'));
    expect(s1.getState().profile.personal).toEqual({ birthNakshatra: 0, birthRashi: null });
    expect(s1.getState().profile.birthNakshatra).toBe(0);

    const s2 = makeStore();
    s2.dispatch(addFamilyMember({ id: 'm2', name: 'Appa', birthNakshatra: 3, birthRashi: 1, activate: true }));
    s2.dispatch(removeFamilyMember('m2'));
    expect(s2.getState().profile.personal).toEqual({ birthNakshatra: null, birthRashi: null });
    expect(s2.getState().profile.birthNakshatra).toBeNull();
    expect(s2.getState().profile.birthRashi).toBeNull();
  });

  it('#2: merges one continuous Rohini interval (Aavani 2026 Chennai) instead of emitting two occurrences', () => {
    const chennai = placeById('chennai');
    const matches = findStarAnniversaries(2026, 4, 3, chennai);
    expect(matches).toHaveLength(1);
    expect(matches[0].date).toEqual({ y: 2026, m: 9, d: 4 });
    expect(matches[0].overlappingDates.length).toBeGreaterThanOrEqual(1);
    expect(matches[0].startMs).not.toBeNull();
    expect(matches[0].window.end.getTime()).toBeGreaterThan(matches[0].startMs!);

    // Also verifies Thithi finder runs cleanly with startMs populated.
    const thithiMatches = findThithiAnniversaries(2026, 4, 'shukla', 11, chennai);
    expect(thithiMatches.length).toBeGreaterThanOrEqual(1);
    expect(thithiMatches[0].startMs).not.toBeNull();
  });

  it('#3 (Option A): groups consecutive annual Vinayagar Chaturthi overlaps under one annual festival card', () => {
    const sydney = upcomingFestivalTimings({ y: 2026, m: 9, d: 1 }, placeById('sydney'), 'sun', 30)
      .filter((u) => u.card.id === 'vinayakaChaturthi');
    expect(sydney).toHaveLength(1);
    expect(sydney[0].card.slots).toHaveLength(2);
    expect(sydney[0].card.tip.en).toContain('14 Sep');
    expect(sydney[0].card.tip.en).toContain('15 Sep');

    const chennai2033 = upcomingFestivalTimings({ y: 2033, m: 8, d: 20 }, placeById('chennai'), 'sun', 20)
      .filter((u) => u.card.id === 'vinayakaChaturthi');
    expect(chennai2033).toHaveLength(1);
    expect(chennai2033[0].card.slots).toHaveLength(2);
    expect(chennai2033[0].card.alternateDates).toEqual([
      { y: 2033, m: 8, d: 28 },
      { y: 2033, m: 8, d: 29 },
    ]);
    // Both days open the same dual-option card directly in NallaNeramScreen.
    const day1 = festivalTimingsForDay(nallaNeramDay({ y: 2026, m: 9, d: 14 }, placeById('sydney'), 'sun'))
      .find((c) => c.id === 'vinayakaChaturthi');
    const day2 = festivalTimingsForDay(nallaNeramDay({ y: 2026, m: 9, d: 15 }, placeById('sydney'), 'sun'))
      .find((c) => c.id === 'vinayakaChaturthi');
    expect(day1?.slots).toHaveLength(2);
    expect(day2?.slots).toHaveLength(2);
    expect(day1?.alternateDates).toEqual([
      { y: 2026, m: 9, d: 14 },
      { y: 2026, m: 9, d: 15 },
    ]);
    expect(day2?.alternateDates).toEqual(day1?.alternateDates);
  });

  it('#2 exhaustive sweep: every 2026 star & thithi match has startMs and displayed date inside [startCivil, endCivil]', () => {
    const realDayPanchang = panchangMod.dayPanchang;
    const cache = new Map<string, ReturnType<typeof realDayPanchang>>();
    const spy = jest.spyOn(panchangMod, 'dayPanchang').mockImplementation((date, place) => {
      const k = `${place.id}|${date.y}-${date.m}-${date.d}`;
      let val = cache.get(k);
      if (!val) {
        val = realDayPanchang(date, place);
        cache.set(k, val);
      }
      return val;
    });
    const cities = [placeById('chennai'), placeById('london'), placeById('sydney')];
    let checked = 0;
    let missingStart = 0;
    let outsideRange = 0;
    try {
      for (const city of cities) {
        for (let m = 0; m < 12; m++) {
          for (let n = 0; n < 27; n++) {
            for (const hit of findStarAnniversaries(2026, m, n, city)) {
              checked++;
              if (hit.startMs === null) {
                missingStart++;
              } else {
                const s = toLocal(new Date(hit.startMs), city).date;
                const e = toLocal(hit.window.end, city).date;
                const dNum = hit.date.y * 10000 + hit.date.m * 100 + hit.date.d;
                const sNum = s.y * 10000 + s.m * 100 + s.d;
                const eNum = e.y * 10000 + e.m * 100 + e.d;
                if (dNum < sNum || dNum > eNum) outsideRange++;
              }
            }
          }
          for (const paksha of ['shukla', 'krishna'] as const) {
            for (let ti = 1; ti <= 15; ti++) {
              for (const hit of findThithiAnniversaries(2026, m, paksha, ti, city)) {
                checked++;
                if (hit.startMs === null) {
                  missingStart++;
                } else {
                  const s = toLocal(new Date(hit.startMs), city).date;
                  const e = toLocal(hit.window.end, city).date;
                  const dNum = hit.date.y * 10000 + hit.date.m * 100 + hit.date.d;
                  const sNum = s.y * 10000 + s.m * 100 + s.d;
                  const eNum = e.y * 10000 + e.m * 100 + e.d;
                  if (dNum < sNum || dNum > eNum) outsideRange++;
                }
              }
            }
          }
        }
      }
    } finally {
      spy.mockRestore();
    }
    expect(checked).toBeGreaterThan(2000);
    expect(missingStart).toBe(0);
    expect(outsideRange).toBe(0);
  }, 60_000);

  it('#4: resets SaveForSheet conflict state cleanly after Cancel and reopening for a compatible Rashi', async () => {
    const store = makeStore();
    // Krittika (2) / Mesha (0)
    store.dispatch(setPersonalProfile({ birthNakshatra: 2, birthRashi: 0, activate: true }));
    const onClose = jest.fn();

    const { rerender } = await render(
      <Provider store={store}>
        <SaveForSheet visible newRashi={2} onClose={onClose} />
      </Provider>,
    );
    // Tap Save on incompatible Mithuna (2) -> opens conflict confirmation.
    await fireEvent.press(screen.getByRole('button', { name: /^(சேமி|Save)$/ }));
    // Cancel the warning.
    await fireEvent.press(screen.getByRole('button', { name: /^(ரத்து|Cancel)$/ }));
    expect(onClose).toHaveBeenCalled();

    // Reopen with compatible Rishabha (1) -> Save button must be visible again, star preserved.
    await rerender(
      <Provider store={store}>
        <SaveForSheet visible={false} newRashi={2} onClose={onClose} />
      </Provider>,
    );
    await rerender(
      <Provider store={store}>
        <SaveForSheet visible newRashi={1} onClose={onClose} />
      </Provider>,
    );
    expect(screen.getByRole('button', { name: /^(சேமி|Save)$/ })).toBeTruthy();
    expect(screen.getAllByText(/கார்த்திகை|Krittika/).length).toBeGreaterThan(0);
  });

  it('#5: statusAt evaluates fixed 6-6 slots before sunrise (London 21 Dec 2026 at 6:30 AM & 7:45 AM)', () => {
    const london = placeById('london');
    const day = nallaNeramDay({ y: 2026, m: 12, d: 21 }, london, 'fixed');
    const at630 = localInstant({ y: 2026, m: 12, d: 21 }, 6 * 60 + 30, london).getTime();
    const at745 = localInstant({ y: 2026, m: 12, d: 21 }, 7 * 60 + 45, london).getTime();

    expect(statusAt(day, at630)).toEqual(
      expect.objectContaining({ kind: 'good', source: 'nallaNeram' }),
    );
    expect(statusAt(day, at745)).toEqual(
      expect.objectContaining({ kind: 'rahu' }),
    );
  });

  it('#7, #8, #9, #12: verifies onPrimary contrast token, city aliases, blocked RECORD_AUDIO, and widget description', () => {
    expect(lightPalette.onPrimary).toBe('#FFFFFF');
    expect(darkPalette.onPrimary).toBe('#150E0C');

    const chennai = placeById('chennai');
    expect(placeMatchesQuery(chennai, 'Madras')).toBe(true);
    expect(placeMatchesQuery(placeById('tiruchirappalli') ?? { id: 'trichy', name: { ta: 'திருச்சி', en: 'Tiruchirappalli' } }, 'Trichy')).toBe(true);
    expect(placeMatchesQuery(placeById('bengaluru') ?? { id: 'bengaluru', name: { ta: 'பெங்களூரு', en: 'Bengaluru' } }, 'Bangalore')).toBe(true);
    expect(placeMatchesQuery(placeById('puducherry') ?? { id: 'puducherry', name: { ta: 'புதுச்சேரி', en: 'Puducherry' } }, 'Pondicherry')).toBe(true);

    const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'app.json'), 'utf8'));
    expect(appJson.expo.version).toBe('1.15.1');
    expect(appJson.expo.android.versionCode).toBe(32);
    expect(appJson.expo.android.blockedPermissions).toContain('android.permission.RECORD_AUDIO');

    const widgetSrc = fs.readFileSync(path.join(__dirname, '..', 'plugins', 'withAndroidWidget.js'), 'utf8');
    expect(widgetSrc).not.toContain('எமகண்டம்');
    expect(widgetSrc).toContain('கரிநாள்');
  });
});
