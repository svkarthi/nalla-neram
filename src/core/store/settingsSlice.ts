import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { VastuBooking } from '../../features/vastu/utils/reminders';
import type { SpecialId } from '../astro/specialDays';
import { DEFAULT_LANG, type Lang } from '../i18n';
import { resetAll } from './actions';

export type SettingsState = {
  language: Lang;
  voice: boolean;
  morningSummary: boolean;
  morningMinutes: number;
  summaryRahu: boolean;
  plannerView: 'list' | 'calendar';
  vastuReminders?: VastuBooking[];
  reminders: boolean;
  /** Specific observance days (e.g. pournami, shashti, pradosham) the user booked reminders for. */
  reminderDays: SpecialId[];
};

const initialState: SettingsState = {
  language: DEFAULT_LANG,
  voice: false,
  morningSummary: false,
  morningMinutes: 420,
  summaryRahu: true,
  plannerView: 'list',
  vastuReminders: [],
  reminders: false,
  reminderDays: [],
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setLanguage(state, action: PayloadAction<Lang>) {
      state.language = action.payload;
    },
    setMorningSummary(state, action: PayloadAction<boolean>) {
      state.morningSummary = action.payload;
    },
    setMorningMinutes(state, action: PayloadAction<number>) {
      state.morningMinutes = action.payload;
    },
    setSummaryRahu(state, action: PayloadAction<boolean>) {
      state.summaryRahu = action.payload;
    },
    setPlannerView(state, action: PayloadAction<'list' | 'calendar'>) {
      state.plannerView = action.payload;
    },
    setVoice(state, action: PayloadAction<boolean>) {
      state.voice = action.payload;
    },
    setVastuReminders(state, action: PayloadAction<VastuBooking[]>) {
      state.vastuReminders = action.payload;
    },
    setReminders(state, action: PayloadAction<boolean>) {
      state.reminders = action.payload;
    },
    toggleReminderDay(state, action: PayloadAction<SpecialId>) {
      const list = state.reminderDays ?? [];
      const idx = list.indexOf(action.payload);
      state.reminderDays = idx >= 0 ? list.filter((id) => id !== action.payload) : [...list, action.payload];
    },
    setReminderDays(state, action: PayloadAction<SpecialId[]>) {
      state.reminderDays = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetAll, () => initialState);
  },
});

export const { setVastuReminders, setMorningSummary, setMorningMinutes, setSummaryRahu, setPlannerView, setLanguage, setVoice, setReminders, toggleReminderDay, setReminderDays } = settingsSlice.actions;
export default settingsSlice.reducer;
