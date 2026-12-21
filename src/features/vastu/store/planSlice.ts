import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { resetAll } from '@core/store/actions';

import type { RoomId } from '../data/rooms';
import type { ZoneId } from '../data/zones';
import type { Placements } from '../utils/scoring';
import { normalizeDegrees } from '../utils/heading';

export type PlanMode = '16' | '9';
export type ChecklistAnswer = 'yes' | 'no' | 'unsure';

export type SavedProperty = {
  id: string;
  name: string;
  imageUri: string | null;
  mode: PlanMode;
  rotation: number;
  placements: Placements;
  facing?: 'N' | 'E' | 'S' | 'W';
  checklist?: Record<string, ChecklistAnswer>;
  updatedAt: number;
};

export type PlanState = {
  /** Top-level fields mirror the active property so existing selectors stay 100% compatible. */
  imageUri: string | null;
  mode: PlanMode;
  /** Clockwise degrees from the top of the plan to north. */
  rotation: number;
  placements: Placements;
  /** N7: Named Vastu properties for switching, duplicating, renaming & comparing. */
  activePropertyId: string;
  properties: SavedProperty[];
};

export const DEFAULT_PROPERTY_ID = 'prop_default';

function makeDefaultProperty(overrides?: Partial<SavedProperty>): SavedProperty {
  return {
    id: DEFAULT_PROPERTY_ID,
    name: 'Home',
    imageUri: null,
    mode: '16',
    rotation: 0,
    placements: {},
    facing: 'E',
    checklist: {},
    updatedAt: 0,
    ...overrides,
  };
}

const initialState: PlanState = {
  imageUri: null,
  mode: '16',
  rotation: 0,
  placements: {},
  activePropertyId: DEFAULT_PROPERTY_ID,
  properties: [makeDefaultProperty()],
};

function ensureProperties(state: PlanState): SavedProperty {
  if (!state.properties || state.properties.length === 0) {
    const migrated = makeDefaultProperty({
      imageUri: state.imageUri,
      mode: state.mode,
      rotation: state.rotation,
      placements: { ...state.placements },
      updatedAt: Date.now(),
    });
    state.properties = [migrated];
    state.activePropertyId = migrated.id;
    return migrated;
  }
  let active = state.properties.find((p) => p.id === state.activePropertyId);
  if (!active) {
    active = state.properties[0];
    state.activePropertyId = active.id;
  }
  return active;
}

function mirrorActiveToRoot(state: PlanState, active: SavedProperty) {
  state.imageUri = active.imageUri;
  state.mode = active.mode;
  state.rotation = active.rotation;
  state.placements = { ...active.placements };
}

const planSlice = createSlice({
  name: 'plan',
  initialState,
  reducers: {
    setImage(state, action: PayloadAction<string | null>) {
      const active = ensureProperties(state);
      active.imageUri = action.payload;
      active.updatedAt = Date.now();
      state.imageUri = action.payload;
    },
    setMode(state, action: PayloadAction<PlanMode>) {
      if (state.mode === action.payload) return;
      const active = ensureProperties(state);
      active.mode = action.payload;
      // Zones differ between modes, so earlier placements no longer apply.
      active.placements = {};
      active.updatedAt = Date.now();
      mirrorActiveToRoot(state, active);
    },
    setRotation(state, action: PayloadAction<number>) {
      const next = Math.round(normalizeDegrees(action.payload) * 10) / 10;
      const active = ensureProperties(state);
      active.rotation = next;
      active.updatedAt = Date.now();
      state.rotation = next;
    },
    placeRoom(state, action: PayloadAction<{ roomId: RoomId; zone: ZoneId }>) {
      const { roomId, zone } = action.payload;
      const active = ensureProperties(state);
      active.placements[roomId] = zone;
      active.updatedAt = Date.now();
      state.placements[roomId] = zone;
    },
    removeRoom(state, action: PayloadAction<RoomId>) {
      const active = ensureProperties(state);
      delete active.placements[action.payload];
      active.updatedAt = Date.now();
      delete state.placements[action.payload];
    },
    clearZone(state, action: PayloadAction<ZoneId>) {
      const active = ensureProperties(state);
      for (const [roomId, zone] of Object.entries(active.placements)) {
        if (zone === action.payload) delete active.placements[roomId as RoomId];
      }
      active.updatedAt = Date.now();
      mirrorActiveToRoot(state, active);
    },
    clearPlacements(state) {
      const active = ensureProperties(state);
      active.placements = {};
      active.updatedAt = Date.now();
      state.placements = {};
    },
    setPropertyFacing(state, action: PayloadAction<'N' | 'E' | 'S' | 'W'>) {
      const active = ensureProperties(state);
      if (active.facing !== action.payload) {
        active.facing = action.payload;
        active.updatedAt = Date.now();
      }
    },
    setPropertyChecklist(state, action: PayloadAction<Record<string, ChecklistAnswer>>) {
      const active = ensureProperties(state);
      active.checklist = action.payload;
      active.updatedAt = Date.now();
    },
    createProperty(state, action: PayloadAction<{ id?: string; name: string; mode?: PlanMode }>) {
      const name = action.payload.name.trim();
      if (!name) return;
      ensureProperties(state);
      const id = action.payload.id?.trim() || `prop_${Date.now()}_${state.properties.length + 1}`;
      const prop = makeDefaultProperty({
        id,
        name,
        mode: action.payload.mode ?? '16',
        updatedAt: Date.now(),
      });
      state.properties.push(prop);
      state.activePropertyId = prop.id;
      mirrorActiveToRoot(state, prop);
    },
    switchProperty(state, action: PayloadAction<string>) {
      const target = state.properties?.find((p) => p.id === action.payload);
      if (!target) return;
      state.activePropertyId = target.id;
      mirrorActiveToRoot(state, target);
    },
    renameProperty(state, action: PayloadAction<{ id: string; name: string }>) {
      const name = action.payload.name.trim();
      if (!name) return;
      const target = state.properties?.find((p) => p.id === action.payload.id);
      if (!target) return;
      target.name = name;
      target.updatedAt = Date.now();
    },
    duplicateProperty(state, action: PayloadAction<{ id: string; name: string; newId?: string }>) {
      const source = state.properties?.find((p) => p.id === action.payload.id);
      const name = action.payload.name.trim();
      if (!source || !name) return;
      const id = action.payload.newId?.trim() || `prop_${Date.now()}_${state.properties.length + 1}`;
      const copy: SavedProperty = {
        ...source,
        id,
        name,
        placements: { ...source.placements },
        checklist: source.checklist ? { ...source.checklist } : {},
        updatedAt: Date.now(),
      };
      state.properties.push(copy);
      state.activePropertyId = copy.id;
      mirrorActiveToRoot(state, copy);
    },
    deleteProperty(state, action: PayloadAction<string>) {
      ensureProperties(state);
      if (state.properties.length <= 1) {
        const fresh = makeDefaultProperty({ updatedAt: Date.now() });
        state.properties = [fresh];
        state.activePropertyId = fresh.id;
        mirrorActiveToRoot(state, fresh);
        return;
      }
      state.properties = state.properties.filter((p) => p.id !== action.payload);
      if (state.activePropertyId === action.payload) {
        const next = state.properties[0];
        state.activePropertyId = next.id;
        mirrorActiveToRoot(state, next);
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetAll, () => initialState);
  },
});

export const {
  setImage,
  setMode,
  setRotation,
  placeRoom,
  removeRoom,
  clearZone,
  clearPlacements,
  setPropertyFacing,
  setPropertyChecklist,
  createProperty,
  switchProperty,
  renameProperty,
  duplicateProperty,
  deleteProperty,
} = planSlice.actions;
export default planSlice.reducer;
