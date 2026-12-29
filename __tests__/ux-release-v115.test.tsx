import { fireEvent, render, screen } from '@testing-library/react-native';
import { configureStore } from '@reduxjs/toolkit';
import fs from 'fs';
import path from 'path';
import { Provider } from 'react-redux';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

import { NAKSHATRAS, RASHIS } from '../src/core/astro/names';
import { daySummary, moonRashiAt } from '../src/core/astro/panchang';
import { julianDay } from '../src/core/astro/time';
import { rasiPalanForDay } from '../src/features/rasi-palan/logic';
import RasiPalanScreen from '../src/features/rasi-palan/screens/RasiPalanScreen';
import NallaNaalScreen from '../src/features/nalla-naal/screens/NallaNaalScreen';
import { judgeDay, nextGoodDay } from '../src/features/nalla-naal/logic';
import { PURPOSE_BY_ID } from '../src/features/nalla-naal/data/purposes';
import { placeById } from '../src/core/astro/places';
import { weddingDay } from '../src/features/porutham/muhurtham';
import { migratePersistedState } from '../src/core/store/migrations';
import profileReducer, {
  addFamilyMember,
  removeFamilyMember,
  restoreFamilyMember,
  saveToDestination,
  selectFamilyMember,
  updateFamilyMember,
} from '../src/core/store/profileSlice';
import settingsReducer, { moveFavorite, setSeniorMode, setThemeMode, toggleFavorite } from '../src/core/store/settingsSlice';
import { buildIcsEvent } from '../src/core/utils/calendarEvent';
import { activeGoodHora, nallaNeramDay, statusAt } from '../src/features/nalla-neram/logic';
import NallaNeramScreen from '../src/features/nalla-neram/screens/NallaNeramScreen';
import '../src/core/i18n';
import { upcoming } from '../src/features/nalla-neram/upcoming';
import { buildWidgetSnapshot, resolveWidgetDay } from '../src/features/nalla-neram/widgetSnapshot';
import padhigamReducer from '../src/features/padhigam/store/padhigamSlice';
import savedComparisonsReducer, {
  addComparison,
  deleteComparison,
  PORUTHAM_CALC_VERSION,
  renameComparison,
} from '../src/features/porutham/store/savedComparisonsSlice';
import compassReducer from '../src/features/vastu/store/compassSlice';
import planReducer, {
  createProperty,
  deleteProperty,
  duplicateProperty,
  placeRoom,
  renameProperty,
  switchProperty,
} from '../src/features/vastu/store/planSlice';
import { analyse, KEY_ROOM_IDS } from '../src/features/vastu/utils/scoring';

const makeStore = () =>
  configureStore({
    reducer: {
      settings: settingsReducer,
      profile: profileReducer,
      plan: planReducer,
      compass: compassReducer,
      padhigam: padhigamReducer,
      savedComparisons: savedComparisonsReducer,
    },
  });

describe('v1.15.0 UX Release Plan verification', () => {
  it('F1: keeps family members independent by stable ID, supports undo, and clears unnamed profile when last member removed', () => {
    const store = makeStore();
    store.dispatch(addFamilyMember({ id: 'm_amma', name: 'Amma', birthNakshatra: 0, birthRashi: 0 }));
    store.dispatch(addFamilyMember({ id: 'm_child', name: 'Child', birthNakshatra: 3, birthRashi: 1 }));

    // Edit Amma only; Child stays untouched.
    store.dispatch(updateFamilyMember({ id: 'm_amma', name: 'Amma', birthNakshatra: 1, birthRashi: 0 }));
    const afterEdit = store.getState().profile;
    expect(afterEdit.members?.find((m) => m.id === 'm_amma')?.birthNakshatra).toBe(1);
    expect(afterEdit.members?.find((m) => m.id === 'm_child')?.birthNakshatra).toBe(3);

    // Switch, delete, undo.
    store.dispatch(selectFamilyMember('m_child'));
    const removed = store.getState().profile.members!.find((m) => m.id === 'm_child')!;
    store.dispatch(removeFamilyMember('m_child'));
    expect(store.getState().profile.members).toHaveLength(1);
    store.dispatch(restoreFamilyMember({ member: removed, index: 1, activate: true }));
    expect(store.getState().profile.members).toHaveLength(2);
    expect(store.getState().profile.activeMemberId).toBe('m_child');

    // Removing the last member clears unnamed profile instead of leaking deleted values.
    store.dispatch(removeFamilyMember('m_amma'));
    store.dispatch(removeFamilyMember('m_child'));
    expect(store.getState().profile.members).toHaveLength(0);
    expect(store.getState().profile.birthNakshatra).toBeNull();
    expect(store.getState().profile.birthRashi).toBeNull();
  });

  it('F2: saveToDestination saves for another member or new member without switching active person', () => {
    const store = makeStore();
    store.dispatch(addFamilyMember({ id: 'm_child', name: 'Child', birthNakshatra: 3, birthRashi: 1 }));
    store.dispatch(
      saveToDestination({
        target: { kind: 'new', name: 'Relative', id: 'm_rel' },
        birthNakshatra: 6,
        birthRashi: 2,
        activate: false,
      }),
    );
    const p = store.getState().profile;
    expect(p.activeMemberId).toBe('m_child');
    expect(p.birthNakshatra).toBe(3);
    expect(p.members?.find((m) => m.id === 'm_rel')?.birthRashi).toBe(2);
  });

  it('F3: London 21 Dec 2026 separates Nalla Neram primary status from favourable Horai and flags tomorrow slots', () => {
    const london = placeById('london');
    const day = nallaNeramDay({ y: 2026, m: 12, d: 21 }, london, 'sun');
    const morning = day.calendarNallaNeram.morning!;
    const insideMorning = morning.start + 5 * 60_000;
    const status = statusAt(day, insideMorning);
    // Avoid periods take strict priority; otherwise good strictly matches displayed Nalla Neram slot.
    if (status?.kind === 'good') {
      expect(status.source).toBe('nallaNeram');
      expect(status.until).toBe(morning.end);
    }
    const hora = activeGoodHora(day, insideMorning);
    if (hora) {
      expect(hora.quality).toBe('good');
    }
    const up = upcoming(day, { birthNakshatra: null, birthRashi: null });
    expect(up.windows.some((w) => w.isTomorrow)).toBe(true);
  });

  it('F6: Vastu scoring reports single-room, partial (missing key rooms), and complete coverage accurately', () => {
    expect(analyse({}).coverage).toBe('empty');
    const single = analyse({ living: 'N' });
    expect(single.coverage).toBe('single');
    expect(single.isProvisional).toBe(true);
    expect(single.assessedCount).toBe(1);

    const partial = analyse({ living: 'N', entrance: 'E' });
    expect(partial.coverage).toBe('partial');
    expect(partial.isProvisional).toBe(true);
    expect(partial.keyRoomsMissing.length).toBe(KEY_ROOM_IDS.length - 1);

    const fullPlacements = Object.fromEntries(KEY_ROOM_IDS.map((id) => [id, 'NE' as const]));
    const complete = analyse(fullPlacements);
    expect(complete.coverage).toBe('complete');
    expect(complete.isProvisional).toBe(false);
  });

  it('Migration v1->v2 is idempotent and preserves light mode, profiles, and legacy Vastu plan', () => {
    const v1 = {
      settings: { language: 'ta', reminders: true, reminderDays: ['pournami'] },
      profile: {
        placeId: 'madurai',
        birthNakshatra: 2,
        birthRashi: 0,
        members: [],
        dayPartBasis: 'fixed',
      },
      plan: {
        imageUri: 'file:///legacy.png',
        mode: '9',
        rotation: 45,
        placements: { kitchen: 'SE' },
      },
    };
    const once = migratePersistedState(v1);
    const twice = migratePersistedState(once);
    expect(twice).toEqual(once);
    expect((once.settings as { themeMode: string }).themeMode).toBe('light');
    expect((once.settings as { seniorMode: boolean }).seniorMode).toBe(false);
    expect((once.settings as { favorites: string[] }).favorites).toEqual([]);
    expect((once.profile as { placeId: string }).placeId).toBe('madurai');
    expect((once.plan as { properties: { mode: string; placements: Record<string, string> }[] }).properties[0].mode).toBe('9');
    expect((once.plan as { properties: { placements: Record<string, string> }[] }).properties[0].placements.kitchen).toBe('SE');
  });

  it('N1/N2/N3/N6/N7/N8: supports widget snapshot rollover, favourites max 4, RFC 5545 ICS, saved matches & properties', () => {
    // N1 widget snapshot
    const chennai = placeById('chennai');
    const fixedNow = Date.UTC(2026, 11, 21, 6, 0, 0);
    const snap = buildWidgetSnapshot(chennai, 'ta', 'sun', fixedNow, 7);
    expect(snap.days).toHaveLength(7);
    expect(snap.labels.nallaNeram).toBe('நல்ல நேரம்');
    expect(snap.labels.rahu).toBe('ராகு காலம்');
    expect(resolveWidgetDay(snap, fixedNow, chennai).expired).toBe(false);
    expect(resolveWidgetDay(snap, fixedNow + 10 * 86_400_000, chennai).expired).toBe(true);

    const enSnap = buildWidgetSnapshot(placeById('london'), 'en', 'sun', fixedNow, 7);
    expect(enSnap.timeZone).toBe('Europe/London');
    expect(enSnap.labels.nallaNeram).toBe('Nalla Neram');
    expect(enSnap.labels.rahu).toBe('Rahu Kalam');
    expect(enSnap.labels.karinaal).toBe('Karinaal');

    // N2 favourites (max 4 + reorder)
    const store = makeStore();
    ['manaiyadi', 'muhurtham', 'birth-star', 'plot-guide', 'rulebook'].forEach((id) =>
      store.dispatch(toggleFavorite(id)),
    );
    expect(store.getState().settings.favorites).toHaveLength(4);
    store.dispatch(moveFavorite({ id: 'muhurtham', direction: 'up' }));
    expect(store.getState().settings.favorites[0]).toBe('muhurtham');

    // N5 & N8 theme/senior
    store.dispatch(setThemeMode('dark'));
    store.dispatch(setSeniorMode(true));
    expect(store.getState().settings.themeMode).toBe('dark');
    expect(store.getState().settings.seniorMode).toBe(true);

    // N3 .ics generation
    const ics = buildIcsEvent({
      title: 'Thai Pongal',
      location: 'Chennai',
      timezone: 'Asia/Kolkata',
      allDayDate: { y: 2027, m: 1, d: 15 },
    });
    expect(ics).toContain('DTSTART;VALUE=DATE:20270115');
    expect(ics).toContain('DTEND;VALUE=DATE:20270116');
    expect(ics).toContain('SUMMARY:Thai Pongal');

    // N6 saved wedding comparisons
    store.dispatch(
      addComparison({ id: 'c1', name: 'Match A', brideStar: 0, brideRashi: 0, groomStar: 3, groomRashi: 1 }),
    );
    expect(store.getState().savedComparisons.items[0].calcVersion).toBe(PORUTHAM_CALC_VERSION);
    store.dispatch(renameComparison({ id: 'c1', name: 'Match A Updated' }));
    expect(store.getState().savedComparisons.items[0].name).toBe('Match A Updated');
    store.dispatch(deleteComparison('c1'));
    expect(store.getState().savedComparisons.items).toHaveLength(0);

    // N7 multi-property Vastu plans
    store.dispatch(placeRoom({ roomId: 'kitchen', zone: 'SE' }));
    store.dispatch(createProperty({ id: 'prop_2', name: 'Rental Flat', mode: '9' }));
    expect(store.getState().plan.properties).toHaveLength(2);
    expect(store.getState().plan.placements).toEqual({});
    store.dispatch(duplicateProperty({ id: 'prop_2', name: 'Rental Copy', newId: 'prop_3' }));
    store.dispatch(renameProperty({ id: 'prop_3', name: 'Corner Flat' }));
    store.dispatch(switchProperty('prop_default'));
    expect(store.getState().plan.placements.kitchen).toBe('SE');
    store.dispatch(deleteProperty('prop_3'));
    expect(store.getState().plan.properties).toHaveLength(2);
  });

  it('Android widget uses localized snapshot labels without hardcoded weekday tables and wires immediate refresh', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'plugins', 'withAndroidWidget.js'), 'utf8');
    expect(src).not.toContain('NALLA_MORNING');
    expect(src).not.toContain('WEEKDAYS_TA');
    expect(src).toContain('widget_nn_label');
    expect(src).toContain('widget_rahu_label');
    expect(src).toContain('karinaalLabel');
    expect(src).toContain('ACTION_TIMEZONE_CHANGED');
    expect(src).toContain('NallaNeramWidgetModule');
    expect(src).toContain('NallaNeramWidgetPackage');

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { addWidgetPackageToMainApplication, addWidgetIntentHandlerToMainActivity } = require('../plugins/withAndroidWidget') as {
      addWidgetPackageToMainApplication: (src: string, pkg?: string) => string;
      addWidgetIntentHandlerToMainActivity: (src: string) => string;
    };
    const sample = `package com.svkarthi.nallaneram\n\nclass MainApplication : Application() {\n  override fun getPackages(): List<ReactPackage> =\n    PackageList(this).packages.apply {\n    }\n}`;
    const once = addWidgetPackageToMainApplication(sample, 'com.svkarthi.nallaneram');
    expect(once).toContain('add(NallaNeramWidgetPackage())');
    expect(addWidgetPackageToMainApplication(once, 'com.svkarthi.nallaneram')).toBe(once);

    const activity = `package com.svkarthi.nallaneram\n\nclass MainActivity : ReactActivity() {\n}`;
    const patched = addWidgetIntentHandlerToMainActivity(activity);
    expect(patched).toContain('widget_date');
    expect(patched).toContain('setIntent(intent)');
    expect(addWidgetIntentHandlerToMainActivity(patched)).toBe(patched);
    expect(src).toContain('consumePendingDate');
  });

  it('Wedding calculations differ across venue and couple inputs on 15 Jan 2027', () => {
    const date = { y: 2027, m: 1, d: 15 };
    const chennaiPublic = weddingDay(date, placeById('chennai'), null, []);
    const londonPublic = weddingDay(date, placeById('london'), null, []);
    expect(chennaiPublic.best?.status).not.toBe(londonPublic.best?.status);

    const bharaniAshwini = weddingDay(
      date,
      placeById('chennai'),
      { bride: { nakshatra: 1, rashi: 0 }, groom: { nakshatra: 0, rashi: 0 } },
      [],
    );
    expect(bharaniAshwini.best?.status).not.toBe(chennaiPublic.best?.status);
  });

  it('NallaNeramScreen updates displayed date when route params change while already open', async () => {
    const store = makeStore();
    const { rerender } = await render(
      <Provider store={store}>
        <NallaNeramScreen route={{ params: { date: { y: 2027, m: 1, d: 14 } } }} />
      </Provider>,
    );
    expect(screen.getByText(/14 ஜனவரி 2027|14 Jan 2027|14 January 2027/)).toBeTruthy();

    await rerender(
      <Provider store={store}>
        <NallaNeramScreen route={{ params: { date: { y: 2027, m: 1, d: 15 }, requestId: 1 } }} />
      </Provider>,
    );
    expect(screen.getByText(/15 ஜனவரி 2027|15 Jan 2027|15 January 2027/)).toBeTruthy();

    // Manually step forward to 16 Jan, then tap the widget for 15 Jan again (new requestId).
    await fireEvent.press(screen.getByLabelText(/அடுத்தது|Next/));
    expect(screen.getByText(/16 ஜனவரி 2027|16 Jan 2027|16 January 2027/)).toBeTruthy();

    await rerender(
      <Provider store={store}>
        <NallaNeramScreen route={{ params: { date: { y: 2027, m: 1, d: 15 }, requestId: 2 } }} />
      </Provider>,
    );
    expect(screen.getByText(/15 ஜனவரி 2027|15 Jan 2027|15 January 2027/)).toBeTruthy();
  });
});

describe('Birth Star shortcuts', () => {
  const reading = { birthRashi: 2, birthNakshatra: 5 };

  it('uses the calculated result in both destinations without changing the active family member', async () => {
    const store = makeStore();
    store.dispatch(addFamilyMember({ id: 'other', name: 'Amma', birthNakshatra: 0, birthRashi: 0 }));
    store.dispatch(selectFamilyMember('other'));
    const saved = store.getState().profile;
    const { rerender } = await render(
      <Provider store={store}><RasiPalanScreen route={{ params: { reading } }} /></Provider>,
    );
    expect(screen.queryByText('Amma')).toBeNull();
    expect(screen.getByText('கணித்த இராசி')).toBeTruthy();
    await rerender(
      <Provider store={store}><NallaNaalScreen route={{ params: { reading, initialFilter: 'good' } }} /></Provider>,
    );
    expect(screen.getByText(`${NAKSHATRAS[5].ta} · ${RASHIS[2].ta}`)).toBeTruthy();
    expect(store.getState().profile).toEqual(saved);
  });

  it('finds the next matching calendar day across a month and checks the lunar sign transition', () => {
    const place = placeById('chennai');
    const date = { y: 2026, m: 12, d: 31 };
    const next = nextGoodDay(date, place, reading)!;
    expect(next.y).toBe(2027);
    expect(judgeDay(daySummary(next, place), PURPOSE_BY_ID.general, reading).score).toBeGreaterThanOrEqual(60);
    const { moonRashi, chandrashtamaEnd } = rasiPalanForDay(date, place);
    expect(moonRashiAt(julianDay(new Date(+chandrashtamaEnd - 1000)))).toBe(moonRashi);
    expect(moonRashiAt(julianDay(new Date(+chandrashtamaEnd + 1000)))).toBe((moonRashi + 1) % 12);
  });
});
