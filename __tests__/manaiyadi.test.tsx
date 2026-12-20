import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Provider } from 'react-redux';

import '@core/i18n';
import profileReducer from '../src/core/store/profileSlice';
import settingsReducer from '../src/core/store/settingsSlice';
import padhigamReducer from '../src/features/padhigam/store/padhigamSlice';
import {
  FAVOURABLE_FLOOR_FEET,
  FAVOURABLE_WALL_HEIGHT_FEET,
  MANAIYADI_FLOOR_TABLE,
  MANAIYADI_GUIDELINES,
  MANAIYADI_WALL_HEIGHT_TABLE,
  ROOM_SIZE_RECOMMENDATIONS,
  YOGA_DIMENSIONS,
  checkFloorSize,
  checkWallHeight,
  matchYogaDimension,
  nearestYogaDimension,
} from '../src/features/vastu/data/manaiyadi';
import ManaiyadiScreen from '../src/features/vastu/screens/ManaiyadiScreen';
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

describe('Manaiyadi Sasthiram data & calculations', () => {
  it('covers 6–100 ft floor sizes and 6–30 ft wall heights with bilingual text', () => {
    expect(MANAIYADI_FLOOR_TABLE.map((row) => row.feet)).toEqual(Array.from({ length: 95 }, (_, i) => i + 6));
    expect(FAVOURABLE_FLOOR_FEET).toHaveLength(52);

    expect(MANAIYADI_WALL_HEIGHT_TABLE.map((row) => row.feet)).toEqual(Array.from({ length: 25 }, (_, i) => i + 6));
    expect(FAVOURABLE_WALL_HEIGHT_FEET).toEqual([6, 8, 10, 11, 12, 13, 16, 17, 20, 21, 22, 27, 28, 29, 30]);

    for (const row of [...MANAIYADI_FLOOR_TABLE, ...MANAIYADI_WALL_HEIGHT_TABLE]) {
      expect(row.effect.ta.trim()).toBeTruthy();
      expect(row.effect.en.trim()).toBeTruthy();
    }
    for (const table of [MANAIYADI_FLOOR_TABLE, MANAIYADI_WALL_HEIGHT_TABLE]) {
      const avoid = table.filter((row) => row.status === 'unfavourable');
      expect(avoid).toHaveLength(table === MANAIYADI_FLOOR_TABLE ? 38 : 8);
      for (const lang of ['ta', 'en'] as const) {
        expect(new Set(avoid.map((row) => row.effect[lang])).size).toBe(avoid.length);
      }
    }
    expect(MANAIYADI_GUIDELINES).toHaveLength(4);
    expect(ROOM_SIZE_RECOMMENDATIONS).toHaveLength(6);
    for (const rec of ROOM_SIZE_RECOMMENDATIONS) {
      expect(rec.room.ta.trim()).toBeTruthy();
      expect(rec.room.en.trim()).toBeTruthy();
      expect(rec.sizes.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('reconciles favourable, unfavourable, and mixed floor ratings', () => {
    for (const f of [21, 70, 87]) {
      expect(checkFloorSize(String(f), '')?.status).toBe('favourable');
    }
    for (const f of [58, 96]) {
      expect(checkFloorSize(String(f), '')?.status).toBe('unfavourable');
    }
    for (const f of [26, 27, 59, 93, 94]) {
      expect(checkFloorSize(String(f), '')?.status).toBe('mixed');
    }
  });

  it('evaluates wall heights (6–30 ft) accurately and marks out-of-range unmapped', () => {
    expect(checkWallHeight('10', '')?.status).toBe('favourable');
    expect(checkWallHeight('14', '')?.status).toBe('mixed');
    expect(checkWallHeight('27', '')?.status).toBe('favourable');
    expect(checkWallHeight('9', '')).toMatchObject({ status: 'unfavourable', alternatives: [8, 10] });
    expect(checkWallHeight('31', '')?.status).toBe('unmapped');
  });

  it('matches all 11 Yoga combinations regardless of width/length order and suggests nearest', () => {
    expect(YOGA_DIMENSIONS).toHaveLength(11);
    expect(matchYogaDimension(16, 10)).toEqual(matchYogaDimension(10, 16));
    expect(matchYogaDimension(10, 16)?.width).toBe(10);
    expect(matchYogaDimension(10, 16)?.length).toBe(16);
    expect(matchYogaDimension(10, 12)).toBeNull();
    expect(nearestYogaDimension(11, 15)).toMatchObject({ width: 10, length: 16 });
  });
});

describe('ManaiyadiScreen UI', () => {
  it('detects Yoga pairs, supports Wall Height presets, Yoga tab auto-fill, and Tables filtering', async () => {
    const store = makeStore();
    await render(
      <Provider store={store}>
        <ManaiyadiScreen route={{ key: 'm', name: 'Manaiyadi' }} />
      </Provider>,
    );

    // Enter a Yoga pair (16 x 10)
    await fireEvent.changeText(screen.getByLabelText('நீளம் · அடி'), '16');
    await fireEvent.changeText(screen.getByLabelText('அகலம் · அடி'), '10');
    expect(screen.getByText('மிகச்சிறந்த யோக அளவு சேர்க்கை!')).toBeTruthy();
    expect(screen.getByText('பரப்பளவு: 160 ச.அடி')).toBeTruthy();

    // Tap 10' wall height preset
    await fireEvent.press(screen.getByLabelText('சுவர் உயரம் · 10 அடி'));
    expect(screen.getByText(/மேன்மையும் உயர்வும் உண்டாகும்/)).toBeTruthy();

    // Switch to Yoga tab & verify room recommendations + tap 6' x 8' to auto-fill calculator
    await fireEvent.press(screen.getByText('யோக அளவுகள்'));
    expect(screen.getByText('11 யோக அளவுகள் (அகலம் × நீளம்)')).toBeTruthy();
    expect(screen.getByText('அறை வாரியாக பரிந்துரைக்கப்பட்ட அளவுகள்')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("பூஜை அறை · 6' × 8'"));
    expect(screen.getByText('பரப்பளவு: 48 ச.அடி')).toBeTruthy();

    // Switch to Tables tab & test Floor -> Wall Height switch + filter
    await fireEvent.press(screen.getByText('அட்டவணை'));
    expect(screen.getByText('நீளம் · அகலம் (6–100 அடி)')).toBeTruthy();
    const mixedFloor = () => screen.getByRole('button', { name: '27 அடி, கலப்பு' });
    const mixedNote = 'புகழ் கூடுதல், விளைச்சலில் பின்னடைவு.';
    expect(screen.queryByText(mixedNote)).toBeNull();
    await fireEvent.press(mixedFloor());
    expect(mixedFloor().props['aria-expanded'] ?? mixedFloor().props.accessibilityState?.expanded).toBe(true);
    expect(screen.getByText(mixedNote)).toBeTruthy();
    await fireEvent.press(mixedFloor());
    expect(screen.queryByText(mixedNote)).toBeNull();
    await fireEvent.press(screen.getByText('சுவர் உயரம் (6–30 அடி)'));
    await fireEvent.press(screen.getByRole('button', { name: '27 அடி, நல்லது' }));
    expect(screen.getByText('பணம் மற்றும் வளம் பெருகும்.')).toBeTruthy();
    expect(screen.getByText('நல்லது (15)')).toBeTruthy();
    await fireEvent.press(screen.getByText('கலப்பு (2)'));
    expect(screen.getByText("14'")).toBeTruthy();
    expect(screen.getByText("25'")).toBeTruthy();
  });
});
