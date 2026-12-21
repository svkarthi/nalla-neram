import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { resetAll } from '@core/store/actions';

/** Increment whenever the 10-Porutham evaluation rules change so saved entries flag version updates. */
export const PORUTHAM_CALC_VERSION = '1.0';

export type SavedComparison = {
  id: string;
  name: string;
  brideStar: number;
  brideRashi: number;
  groomStar: number;
  groomRashi: number;
  calcVersion: string;
  createdAt: number;
  updatedAt: number;
};

export type SavedComparisonsState = {
  items: SavedComparison[];
};

const initialState: SavedComparisonsState = {
  items: [],
};

const savedComparisonsSlice = createSlice({
  name: 'savedComparisons',
  initialState,
  reducers: {
    addComparison(
      state,
      action: PayloadAction<{
        id?: string;
        name: string;
        brideStar: number;
        brideRashi: number;
        groomStar: number;
        groomRashi: number;
      }>,
    ) {
      const name = action.payload.name.trim();
      if (!name) return;
      const now = Date.now();
      const id = action.payload.id?.trim() || `cmp_${now}_${state.items.length + 1}`;
      state.items.unshift({
        id,
        name,
        brideStar: action.payload.brideStar,
        brideRashi: action.payload.brideRashi,
        groomStar: action.payload.groomStar,
        groomRashi: action.payload.groomRashi,
        calcVersion: PORUTHAM_CALC_VERSION,
        createdAt: now,
        updatedAt: now,
      });
    },
    renameComparison(state, action: PayloadAction<{ id: string; name: string }>) {
      const name = action.payload.name.trim();
      if (!name) return;
      const item = state.items.find((x) => x.id === action.payload.id);
      if (!item) return;
      item.name = name;
      item.updatedAt = Date.now();
    },
    deleteComparison(state, action: PayloadAction<string>) {
      state.items = state.items.filter((x) => x.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetAll, () => initialState);
  },
});

export const { addComparison, renameComparison, deleteComparison } = savedComparisonsSlice.actions;
export default savedComparisonsSlice.reducer;
