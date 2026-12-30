import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { VastuBooking } from '../../features/vastu/utils/reminders';
import type { SpecialId } from '../astro/specialDays';
import { DEFAULT_LANG, type Lang } from '../i18n';
import type { ThemeMode } from '../theme';
import { resetAll } from './actions';

export type FavoriteDestinationId =
  | 'nalla-neram'
  | 'nalla-naal'
  | 'viratha-naatkal'
  | 'rasi-palan'
  | 'padhigam'
  | 'vastu'
  | 'manaiyadi'
  | 'entrance-finder'
  | 'plot-guide'
  | 'home-checklist'
  | 'porutham'
  | 'muhurtham'
  | 'birth-star'
  | 'tamil-date-finder'
  | 'rulebook';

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
  /** N8: Light (default), Dark, or System appearance. */
  themeMode: ThemeMode;
  /** N5: Senior-friendly mode with larger text, spacing, and 52px touch targets. */
  seniorMode: boolean;
  /** U1: Whether the skippable inline first-use language/city strip on Home was dismissed. */
  onboardingDismissed: boolean;
  /** N2: Pinned favourite destination IDs (default empty, max 4). */
  favorites: string[];
  /** Number of distinct local days the user has opened the app (used for gentle In-App Review timing). */
  reviewVisitDays?: number;
  /** Last local YYYY-MM-DD recorded toward `reviewVisitDays`. */
  lastVisitDate?: string | null;
  /** Epoch ms when the native In-App Review sheet was last requested. */
  lastReviewPromptAt?: number | null;
};

const MAX_FAVORITES = 4;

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
  themeMode: 'light',
  seniorMode: false,
  onboardingDismissed: false,
  favorites: [],
  reviewVisitDays: 0,
  lastVisitDate: null,
  lastReviewPromptAt: null,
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
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      state.themeMode = action.payload;
    },
    setSeniorMode(state, action: PayloadAction<boolean>) {
      state.seniorMode = action.payload;
    },
    setOnboardingDismissed(state, action: PayloadAction<boolean>) {
      state.onboardingDismissed = action.payload;
    },
    toggleFavorite(state, action: PayloadAction<string>) {
      const current = state.favorites ?? [];
      if (current.includes(action.payload)) {
        state.favorites = current.filter((id) => id !== action.payload);
      } else if (current.length < MAX_FAVORITES) {
        state.favorites = [...current, action.payload];
      }
    },
    setFavorites(state, action: PayloadAction<string[]>) {
      state.favorites = Array.from(new Set(action.payload)).slice(0, MAX_FAVORITES);
    },
    moveFavorite(state, action: PayloadAction<{ id: string; direction: 'up' | 'down' }>) {
      const list = [...(state.favorites ?? [])];
      const idx = list.indexOf(action.payload.id);
      if (idx < 0) return;
      const target = action.payload.direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= list.length) return;
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      state.favorites = list;
    },
    recordVisitDay(state, action: PayloadAction<string>) {
      if (state.lastVisitDate === action.payload) return;
      state.lastVisitDate = action.payload;
      state.reviewVisitDays = (state.reviewVisitDays ?? 0) + 1;
    },
    markReviewPrompted(state, action: PayloadAction<number>) {
      state.lastReviewPromptAt = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetAll, () => initialState);
  },
});

export const {
  setVastuReminders,
  setMorningSummary,
  setMorningMinutes,
  setSummaryRahu,
  setPlannerView,
  setLanguage,
  setVoice,
  setReminders,
  toggleReminderDay,
  setReminderDays,
  setThemeMode,
  setSeniorMode,
  setOnboardingDismissed,
  toggleFavorite,
  setFavorites,
  moveFavorite,
  recordVisitDay,
  markReviewPrompted,
} = settingsSlice.actions;
export default settingsSlice.reducer;
