import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Provider } from 'react-redux';

import '@core/i18n';
import { findStarAnniversaries, findThithiAnniversaries, lookupTamilDate } from '../src/core/astro/anniversary';
import { DEFAULT_PLACE_ID, placeById } from '../src/core/astro/places';

const DEFAULT_PLACE = placeById(DEFAULT_PLACE_ID);
import profileReducer, {
  removeFamilyMember,
  saveFamilyMember,
  selectFamilyMember,
  setBirthNakshatra,
  setBirthRashi,
} from '../src/core/store/profileSlice';
import settingsReducer from '../src/core/store/settingsSlice';
import TamilDateFinderScreen from '../src/features/anniversary/screens/TamilDateFinderScreen';
import padhigamReducer from '../src/features/padhigam/store/padhigamSlice';
import compassReducer from '../src/features/vastu/store/compassSlice';
import planReducer from '../src/features/vastu/store/planSlice';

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

describe('Family Profiles (profileSlice)', () => {
  it('saves, switches, updates, and removes family members while syncing active birth details', () => {
    const store = makeStore();

    store.dispatch(saveFamilyMember({ name: 'அம்மா', birthNakshatra: 3, birthRashi: 1 }));
    store.dispatch(saveFamilyMember({ name: 'அப்பா', birthNakshatra: 9, birthRashi: 4 }));

    let state = store.getState().profile;
    expect(state.members).toHaveLength(2);
    expect(state.birthNakshatra).toBe(9);
    expect(state.birthRashi).toBe(4);

    const ammaId = state.members![0].id;
    const appaId = state.members![1].id;

    store.dispatch(selectFamilyMember(ammaId));
    state = store.getState().profile;
    expect(state.activeMemberId).toBe(ammaId);
    expect(state.birthNakshatra).toBe(3);
    expect(state.birthRashi).toBe(1);

    // Editing active star/rashi updates the active family member too
    store.dispatch(setBirthNakshatra(4));
    store.dispatch(setBirthRashi(2));
    state = store.getState().profile;
    expect(state.members!.find((m) => m.id === ammaId)).toMatchObject({
      birthNakshatra: 4,
      birthRashi: 2,
    });

    // Removing active member falls back to remaining member
    store.dispatch(removeFamilyMember(ammaId));
    state = store.getState().profile;
    expect(state.members).toHaveLength(1);
    expect(state.activeMemberId).toBe(appaId);
    expect(state.birthNakshatra).toBe(9);
    expect(state.birthRashi).toBe(4);
  });
});

describe('Tamil Date & Star/Thithi Anniversary Finder', () => {
  it('converts a Gregorian date to its Tamil solar date, Paksha, Thithi and Nakshatra', () => {
    const res = lookupTamilDate({ y: 2026, m: 4, d: 14 }, DEFAULT_PLACE);
    expect(res.tamil.month).toBe(0); // Chithirai
    expect(res.tamil.day).toBe(1);
    expect(res.tithiInPaksha).toBeGreaterThanOrEqual(1);
    expect(res.tithiInPaksha).toBeLessThanOrEqual(15);
    expect(res.nakshatra.index).toBeGreaterThanOrEqual(0);
    expect(res.nakshatra.index).toBeLessThanOrEqual(26);
  });

  it('finds star birthdays in a given Tamil month and Gregorian year', () => {
    // Aavani (month 4) Rohini (nakshatra 3) in 2026
    const matches = findStarAnniversaries(2026, 4, 3, DEFAULT_PLACE);
    expect(matches.length).toBeGreaterThanOrEqual(1);
    for (const m of matches) {
      expect(m.date.y).toBe(2026);
      expect(m.tamil.month).toBe(4);
      expect(m.window.index).toBe(3);
    }
  });

  it('finds Margazhi star dates across January and December of the same Gregorian year', () => {
    // Margazhi (month 8) Thiruvathirai (nakshatra 5) in 2026
    const matches = findStarAnniversaries(2026, 8, 5, DEFAULT_PLACE);
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(matches.every((m) => m.tamil.month === 8 && m.window.index === 5)).toBe(true);
  });

  it('finds annual Thithi dates for Shukla and Krishna paksha', () => {
    // Margazhi (month 8) Shukla Ekadashi (11) in 2026 (Vaikunta Ekadashi)
    const matches = findThithiAnniversaries(2026, 8, 'shukla', 11, DEFAULT_PLACE);
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(matches.every((m) => m.tamil.month === 8 && m.window.index === 10)).toBe(true);

    // Purattasi (month 5) Krishna Amavasai (15 -> index 29) in 2026
    const amavasai = findThithiAnniversaries(2026, 5, 'krishna', 15, DEFAULT_PLACE);
    expect(amavasai.length).toBeGreaterThanOrEqual(1);
    expect(amavasai.every((m) => m.tamil.month === 5 && m.window.index === 29)).toBe(true);
  });

  it('identifies example Thithi inputs even with a saved star and a chosen Tamil month', async () => {
    const store = makeStore();
    store.dispatch(setBirthNakshatra(0));
    await render(<Provider store={store}><TamilDateFinderScreen /></Provider>);
    await fireEvent.press(screen.getByText('ஆடி'));
    expect(screen.queryByText(/எடுத்துக்காட்டுத் தேர்வுகள்/)).toBeNull();
    await fireEvent.press(screen.getByLabelText('திதி நாள்'));
    expect(screen.getByText(/எடுத்துக்காட்டுத் தேர்வுகள்.*ஏகாதசி/)).toBeTruthy();
    await fireEvent.press(screen.getByText('சப்தமி'));
    expect(screen.queryByText(/எடுத்துக்காட்டுத் தேர்வுகள்/)).toBeNull();
  }, 20000);

  it('renders TamilDateFinderScreen and switches across Star, Thithi, and Converter tabs', async () => {
    const store = makeStore();
    await render(
      <Provider store={store}>
        <TamilDateFinderScreen />
      </Provider>,
    );
    expect(screen.getByLabelText('நட்சத்திர நாள்')).toHaveTextContent('நட்சத்திரம்');
    expect(screen.getByLabelText('திதி நாள்')).toHaveTextContent('திதி');
    expect(screen.getByText('தேதி மாற்றி')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('திதி நாள்'));
    expect(screen.getByText('வளர்பிறை')).toBeTruthy();
    expect(screen.getByText('தேய்பிறை')).toBeTruthy();

    await fireEvent.press(screen.getByText('தேதி மாற்றி'));
    expect(screen.getByText('ஆங்கில தேதி')).toBeTruthy();
  }, 20000);
});
