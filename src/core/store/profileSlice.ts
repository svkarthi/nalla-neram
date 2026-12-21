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
  /** Unnamed personal profile kept separate from named family members so edits never bleed across records. */
  personal?: {
    birthNakshatra: number | null;
    birthRashi: number | null;
  };
  /** Saved household profiles for 1-tap switching across Rasi Palan & Nalla Naal. */
  members?: FamilyMember[];
  /** Currently active family member ID, or `null` when using the unnamed personal profile. */
  activeMemberId?: string | null;
  /** How Rahu Kalam, Yamagandam and Kuligai are measured. */
  dayPartBasis: 'sun' | 'fixed';
};

const initialState: ProfileState = {
  placeId: DEFAULT_PLACE_ID,
  birthNakshatra: null,
  birthRashi: null,
  personal: { birthNakshatra: null, birthRashi: null },
  members: [],
  activeMemberId: null,
  dayPartBasis: 'sun',
};

function syncActiveValues(state: ProfileState) {
  if (state.activeMemberId && state.members) {
    const active = state.members.find((m) => m.id === state.activeMemberId);
    if (active) {
      state.birthNakshatra = active.birthNakshatra;
      state.birthRashi = active.birthRashi;
      return;
    }
    state.activeMemberId = null;
  }
  state.birthNakshatra = state.personal?.birthNakshatra ?? null;
  state.birthRashi = state.personal?.birthRashi ?? null;
}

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
        if (m) {
          m.birthNakshatra = action.payload;
          return;
        }
      }
      if (!state.personal) state.personal = { birthNakshatra: null, birthRashi: state.birthRashi };
      state.personal.birthNakshatra = action.payload;
    },
    setBirthRashi(state, action: PayloadAction<number | null>) {
      state.birthRashi = action.payload;
      if (state.activeMemberId && state.members) {
        const m = state.members.find((x) => x.id === state.activeMemberId);
        if (m) {
          m.birthRashi = action.payload;
          return;
        }
      }
      if (!state.personal) state.personal = { birthNakshatra: state.birthNakshatra, birthRashi: null };
      state.personal.birthRashi = action.payload;
    },
    /** Explicitly updates the unnamed personal profile without changing or overwriting named members. */
    setPersonalProfile(
      state,
      action: PayloadAction<{ birthNakshatra: number | null; birthRashi: number | null; activate?: boolean }>,
    ) {
      state.personal = {
        birthNakshatra: action.payload.birthNakshatra,
        birthRashi: action.payload.birthRashi,
      };
      if (action.payload.activate !== false) {
        state.activeMemberId = null;
      }
      syncActiveValues(state);
    },
    /** Switches to the unnamed personal profile. */
    selectPersonalProfile(state) {
      state.activeMemberId = null;
      syncActiveValues(state);
    },
    /** F1: Creates a brand new family member by stable ID, never overwriting an existing record. */
    addFamilyMember(
      state,
      action: PayloadAction<{
        id?: string;
        name: string;
        birthNakshatra: number | null;
        birthRashi: number | null;
        activate?: boolean;
      }>,
    ) {
      const name = action.payload.name.trim();
      if (!name) return;
      if (!state.members) state.members = [];
      let id = action.payload.id?.trim() || `m_${Date.now()}_${state.members.length + 1}`;
      while (state.members.some((m) => m.id === id)) {
        id = `${id}_x`;
      }
      state.members.push({
        id,
        name,
        birthNakshatra: action.payload.birthNakshatra,
        birthRashi: action.payload.birthRashi,
      });
      if (action.payload.activate !== false) {
        state.activeMemberId = id;
      }
      syncActiveValues(state);
    },
    /** F1: Updates an existing member ONLY by matching stable ID. */
    updateFamilyMember(
      state,
      action: PayloadAction<{
        id: string;
        name: string;
        birthNakshatra: number | null;
        birthRashi: number | null;
      }>,
    ) {
      const name = action.payload.name.trim();
      if (!name || !state.members) return;
      const existing = state.members.find((x) => x.id === action.payload.id);
      if (!existing) return;
      existing.name = name;
      existing.birthNakshatra = action.payload.birthNakshatra;
      existing.birthRashi = action.payload.birthRashi;
      syncActiveValues(state);
    },
    /** Backwards-compatible wrapper used by earlier callers/tests. */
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
      syncActiveValues(state);
    },
    /** F1: Restores a previously deleted member (Undo flow). */
    restoreFamilyMember(
      state,
      action: PayloadAction<{ member: FamilyMember; index?: number; activate?: boolean }>,
    ) {
      if (!state.members) state.members = [];
      const { member, index, activate } = action.payload;
      if (state.members.some((m) => m.id === member.id)) return;
      if (index !== undefined && index >= 0 && index <= state.members.length) {
        state.members.splice(index, 0, member);
      } else {
        state.members.push(member);
      }
      if (activate) state.activeMemberId = member.id;
      syncActiveValues(state);
    },
    selectFamilyMember(state, action: PayloadAction<string>) {
      const member = state.members?.find((x) => x.id === action.payload);
      if (!member) return;
      state.activeMemberId = member.id;
      syncActiveValues(state);
    },
    /**
     * F1: Removes a member. When the last member is removed and there is no saved unnamed personal profile,
     * clear birthNakshatra/birthRashi to `null` so deleted values never linger as the unnamed profile.
     */
    removeFamilyMember(state, action: PayloadAction<string>) {
      if (!state.members) return;
      state.members = state.members.filter((x) => x.id !== action.payload);
      if (state.activeMemberId === action.payload) {
        const next = state.members[0] ?? null;
        state.activeMemberId = next ? next.id : null;
        if (!next) {
          // Do not leave deleted member values behind as the unnamed personal profile.
          if (
            state.personal &&
            state.personal.birthNakshatra === state.birthNakshatra &&
            state.personal.birthRashi === state.birthRashi
          ) {
            state.personal = { birthNakshatra: null, birthRashi: null };
          }
          state.birthNakshatra = state.personal?.birthNakshatra ?? null;
          state.birthRashi = state.personal?.birthRashi ?? null;
        } else {
          state.birthNakshatra = next.birthNakshatra;
          state.birthRashi = next.birthRashi;
        }
      }
    },
    /** F2: Save star/Rasi to an explicit target without silently changing the active person. */
    saveToDestination(
      state,
      action: PayloadAction<{
        target: { kind: 'personal' } | { kind: 'member'; id: string } | { kind: 'new'; name: string; id?: string };
        birthNakshatra: number | null;
        birthRashi: number | null;
        activate?: boolean;
      }>,
    ) {
      const { target, birthNakshatra, birthRashi, activate = false } = action.payload;
      if (target.kind === 'personal') {
        state.personal = { birthNakshatra, birthRashi };
        if (activate) state.activeMemberId = null;
      } else if (target.kind === 'member') {
        const existing = state.members?.find((m) => m.id === target.id);
        if (!existing) return;
        existing.birthNakshatra = birthNakshatra;
        existing.birthRashi = birthRashi;
        if (activate) state.activeMemberId = existing.id;
      } else {
        const name = target.name.trim();
        if (!name) return;
        if (!state.members) state.members = [];
        const id = target.id?.trim() || `m_${Date.now()}_${state.members.length + 1}`;
        state.members.push({ id, name, birthNakshatra, birthRashi });
        if (activate) state.activeMemberId = id;
      }
      syncActiveValues(state);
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
  setPersonalProfile,
  selectPersonalProfile,
  addFamilyMember,
  updateFamilyMember,
  saveFamilyMember,
  restoreFamilyMember,
  selectFamilyMember,
  removeFamilyMember,
  saveToDestination,
  setDayPartBasis,
} = profileSlice.actions;
export default profileSlice.reducer;
