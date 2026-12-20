import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { DEFAULT_PLACE_ID } from '../astro/places';
import { resetAll } from './actions';

export type FamilyMember = {
  id: string;
  name: string;
  birthNakshatra: number | null;
  birthRashi: number | null;
};

export type ProfileState = {
  placeId: string;
  /** Birth nakshatra 0-26, used for Tarabalam; `null` when not set. */
  birthNakshatra: number | null;
  /** Birth rashi 0-11, used for Chandrabalam; `null` when not set. */
  birthRashi: number | null;
  /** Saved household profiles for 1-tap switching across Rasi Palan & Nalla Naal. */
  members?: FamilyMember[];
  /** Currently active family member ID, or `null` when using the single unnamed profile. */
  activeMemberId?: string | null;
  /** How Rahu Kalam, Yamagandam and Kuligai are measured. */
  dayPartBasis: 'sun' | 'fixed';
};

const initialState: ProfileState = {
  placeId: DEFAULT_PLACE_ID,
  birthNakshatra: null,
  birthRashi: null,
  members: [],
  activeMemberId: null,
  dayPartBasis: 'sun',
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setPlace(state, action: PayloadAction<string>) {
      state.placeId = action.payload;
    },
    setBirthNakshatra(state, action: PayloadAction<number | null>) {
      state.birthNakshatra = action.payload;
      if (state.activeMemberId && state.members) {
        const m = state.members.find((x) => x.id === state.activeMemberId);
        if (m) m.birthNakshatra = action.payload;
      }
    },
    setBirthRashi(state, action: PayloadAction<number | null>) {
      state.birthRashi = action.payload;
      if (state.activeMemberId && state.members) {
        const m = state.members.find((x) => x.id === state.activeMemberId);
        if (m) m.birthRashi = action.payload;
      }
    },
    saveFamilyMember(
      state,
      action: PayloadAction<{
        id?: string;
        name: string;
        birthNakshatra: number | null;
        birthRashi: number | null;
      }>,
    ) {
      const name = action.payload.name.trim();
      if (!name) return;
      if (!state.members) state.members = [];
      const existing = action.payload.id ? state.members.find((x) => x.id === action.payload.id) : undefined;
      if (existing) {
        existing.name = name;
        existing.birthNakshatra = action.payload.birthNakshatra;
        existing.birthRashi = action.payload.birthRashi;
        state.activeMemberId = existing.id;
      } else {
        const id = action.payload.id || `m_${Date.now()}_${state.members.length + 1}`;
        state.members.push({
          id,
          name,
          birthNakshatra: action.payload.birthNakshatra,
          birthRashi: action.payload.birthRashi,
        });
        state.activeMemberId = id;
      }
      state.birthNakshatra = action.payload.birthNakshatra;
      state.birthRashi = action.payload.birthRashi;
    },
    selectFamilyMember(state, action: PayloadAction<string>) {
      const member = state.members?.find((x) => x.id === action.payload);
      if (!member) return;
      state.activeMemberId = member.id;
      state.birthNakshatra = member.birthNakshatra;
      state.birthRashi = member.birthRashi;
    },
    removeFamilyMember(state, action: PayloadAction<string>) {
      if (!state.members) return;
      state.members = state.members.filter((x) => x.id !== action.payload);
      if (state.activeMemberId === action.payload) {
        const next = state.members[0] ?? null;
        state.activeMemberId = next ? next.id : null;
        if (next) {
          state.birthNakshatra = next.birthNakshatra;
          state.birthRashi = next.birthRashi;
        }
      }
    },
    setDayPartBasis(state, action: PayloadAction<'sun' | 'fixed'>) {
      state.dayPartBasis = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetAll, () => initialState);
  },
});

export const {
  setPlace,
  setBirthNakshatra,
  setBirthRashi,
  saveFamilyMember,
  selectFamilyMember,
  removeFamilyMember,
  setDayPartBasis,
} = profileSlice.actions;
export default profileSlice.reducer;
