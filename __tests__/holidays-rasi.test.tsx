import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react-native';
import { Provider } from 'react-redux';

import '../src/core/i18n';
import i18n from '../src/core/i18n';
import { chandrashtamaRashi } from '../src/core/astro/dayExtras';
import { holidaysOn } from '../src/core/astro/holidays';
import { placeById } from '../src/core/astro/places';
import profile from '../src/core/store/profileSlice';
import settings from '../src/core/store/settingsSlice';
import padhigam from '../src/features/padhigam/store/padhigamSlice';
import { rasiPalanForDay } from '../src/features/rasi-palan/logic';
import RasiPalanScreen from '../src/features/rasi-palan/screens/RasiPalanScreen';
import compass from '../src/features/vastu/store/compassSlice';
import plan from '../src/features/vastu/store/planSlice';

const chennai = placeById('chennai');
const makeStore = () => configureStore({ reducer: { settings, profile, plan, compass, padhigam } });

describe('Tamil Nadu Govt & Bank Holidays', () => {
  it('detects fixed TN Govt holidays and Bank Closing day', () => {
    expect(holidaysOn({ y: 2026, m: 1, d: 26 }).some((h) => h.id === 'republicDay' && h.kind === 'govt')).toBe(true);
    expect(holidaysOn({ y: 2026, m: 4, d: 1 }).some((h) => h.id === 'bankClosing' && h.kind === 'bank')).toBe(true);
    expect(holidaysOn({ y: 2026, m: 8, d: 15 }).some((h) => h.id === 'independenceDay')).toBe(true);
    expect(holidaysOn({ y: 2026, m: 12, d: 25 }).some((h) => h.id === 'christmas')).toBe(true);
  });

  it('computes Good Friday accurately (2026-04-03) and movable TN holidays', () => {
    expect(holidaysOn({ y: 2026, m: 4, d: 3 }).some((h) => h.id === 'goodFriday')).toBe(true);
    expect(holidaysOn({ y: 2026, m: 3, d: 21 }).some((h) => h.id === 'ramzan')).toBe(true);
  });

  it('flags 2nd and 4th Saturdays as Bank Holidays (not 1st or 3rd)', () => {
    // Dec 2026 Saturdays: 5 (1st), 12 (2nd), 19 (3rd), 26 (4th)
    expect(holidaysOn({ y: 2026, m: 12, d: 5 }).some((h) => h.kind === 'bank')).toBe(false);
    expect(holidaysOn({ y: 2026, m: 12, d: 12 }).some((h) => h.id === 'bankSat2' && h.kind === 'bank')).toBe(true);
    expect(holidaysOn({ y: 2026, m: 12, d: 19 }).some((h) => h.kind === 'bank')).toBe(false);
    expect(holidaysOn({ y: 2026, m: 12, d: 26 }).some((h) => h.id === 'bankSat4' && h.kind === 'bank')).toBe(true);
  });

  it('includes lunar Hindu TN Govt holidays passed via specialIds', () => {
    expect(holidaysOn({ y: 2026, m: 11, d: 8 }, ['deepavali']).some((h) => h.id === 'deepavali' && h.kind === 'govt')).toBe(true);
  });
});

describe('Daily Rasi Palan', () => {
  it('produces 12 distinct Rashis with houses 1..12 and exact Chandrashtamam', () => {
    const palan = rasiPalanForDay({ y: 2026, m: 12, d: 15 }, chennai);
    expect(palan.entries).toHaveLength(12);
    const houses = new Set(palan.entries.map((e) => e.house));
    expect(houses.size).toBe(12);
    const chandraEntries = palan.entries.filter((e) => e.isChandrashtama);
    expect(chandraEntries).toHaveLength(1);
    expect(chandraEntries[0].rashi).toBe(chandrashtamaRashi(palan.moonRashi));
    expect(chandraEntries[0].rashi).toBe(palan.chandrashtamaFor);
  });

  it('renders RasiPalanScreen in Tamil without raw i18n keys', async () => {
    await i18n.changeLanguage('ta');
    await render(
      <Provider store={makeStore()}>
        <RasiPalanScreen />
      </Provider>,
    );
    expect(screen.getByText(/இன்றைய சந்திர சஞ்சாரப் பலன்கள்/)).toBeTruthy();
    expect(screen.getAllByText(/மேஷம்/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/மீனம்/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^[a-zA-Z]+\.[a-zA-Z.]+$/)).toBeNull();
  });
});
