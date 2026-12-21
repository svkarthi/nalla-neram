import { DEFAULT_PROPERTY_ID, type PlanState } from '../../features/vastu/store/planSlice';
import type { ProfileState } from './profileSlice';
import type { SettingsState } from './settingsSlice';

/**
 * Pure, idempotent Redux-Persist migration from v1 to v2.
 * Preserves existing profiles, reminders, compass settings, reading progress, and Vastu plan verbatim
 * while initializing new fields safely for v1.15.0.
 */
export function migratePersistedState(raw: Record<string, unknown> | undefined | null): Record<string, unknown> {
  const state: Record<string, unknown> = raw && typeof raw === 'object' ? { ...raw } : {};

  // Settings slice defaults (preserve light theme on upgrade!)
  const s = (state.settings && typeof state.settings === 'object' ? { ...state.settings } : {}) as Partial<SettingsState>;
  state.settings = {
    language: 'ta',
    voice: false,
    morningSummary: false,
    morningMinutes: 420,
    summaryRahu: true,
    plannerView: 'list',
    vastuReminders: [],
    reminders: false,
    reminderDays: [],
    ...s,
    themeMode: s.themeMode === 'dark' || s.themeMode === 'system' || s.themeMode === 'light' ? s.themeMode : 'light',
    seniorMode: typeof s.seniorMode === 'boolean' ? s.seniorMode : false,
    onboardingDismissed: typeof s.onboardingDismissed === 'boolean' ? s.onboardingDismissed : false,
    favorites: Array.isArray(s.favorites)
      ? Array.from(new Set(s.favorites.filter((x): x is string => typeof x === 'string'))).slice(0, 4)
      : [],
  };

  // Profile slice: preserve existing members & unnamed personal profile without losing anything.
  const p = (state.profile && typeof state.profile === 'object' ? { ...state.profile } : {}) as Partial<ProfileState>;
  const members = Array.isArray(p.members)
    ? p.members.filter(
        (m): m is NonNullable<ProfileState['members']>[number] =>
          Boolean(m && typeof m === 'object' && typeof m.id === 'string' && typeof m.name === 'string'),
      )
    : [];
  const activeMember = p.activeMemberId ? members.find((m) => m.id === p.activeMemberId) : undefined;
  const birthNakshatra = typeof p.birthNakshatra === 'number' ? p.birthNakshatra : null;
  const birthRashi = typeof p.birthRashi === 'number' ? p.birthRashi : null;
  const personal =
    p.personal && typeof p.personal === 'object'
      ? {
          birthNakshatra: typeof p.personal.birthNakshatra === 'number' ? p.personal.birthNakshatra : null,
          birthRashi: typeof p.personal.birthRashi === 'number' ? p.personal.birthRashi : null,
        }
      : {
          birthNakshatra: activeMember ? null : birthNakshatra,
          birthRashi: activeMember ? null : birthRashi,
        };
  state.profile = {
    placeId: typeof p.placeId === 'string' ? p.placeId : 'chennai',
    dayPartBasis: p.dayPartBasis === 'fixed' ? 'fixed' : 'sun',
    members,
    activeMemberId: activeMember ? activeMember.id : null,
    personal,
    birthNakshatra: activeMember ? activeMember.birthNakshatra : personal.birthNakshatra,
    birthRashi: activeMember ? activeMember.birthRashi : personal.birthRashi,
  };

  // Plan slice: migrate single legacy plan into properties[0] once without altering layout.
  const pl = (state.plan && typeof state.plan === 'object' ? { ...state.plan } : {}) as Partial<PlanState>;
  const legacyPlacements = pl.placements && typeof pl.placements === 'object' ? { ...pl.placements } : {};
  const legacyMode = pl.mode === '9' ? '9' : '16';
  const legacyRotation = typeof pl.rotation === 'number' ? pl.rotation : 0;
  const legacyImage = typeof pl.imageUri === 'string' ? pl.imageUri : null;
  const hasProperties = Array.isArray(pl.properties) && pl.properties.length > 0;
  const properties = hasProperties
    ? pl.properties!.filter((prop) => prop && typeof prop === 'object' && typeof prop.id === 'string')
    : [
        {
          id: DEFAULT_PROPERTY_ID,
          name: 'Home',
          imageUri: legacyImage,
          mode: legacyMode,
          rotation: legacyRotation,
          placements: legacyPlacements,
          facing: 'E' as const,
          checklist: {},
          updatedAt: 0,
        },
      ];
  const safeProperties = properties.length > 0 ? properties : [
    {
      id: DEFAULT_PROPERTY_ID,
      name: 'Home',
      imageUri: null,
      mode: '16' as const,
      rotation: 0,
      placements: {},
      facing: 'E' as const,
      checklist: {},
      updatedAt: 0,
    },
  ];
  const activeProp =
    safeProperties.find((prop) => prop.id === pl.activePropertyId) ?? safeProperties[0];
  state.plan = {
    imageUri: activeProp.imageUri,
    mode: activeProp.mode,
    rotation: activeProp.rotation,
    placements: { ...activeProp.placements },
    activePropertyId: activeProp.id,
    properties: safeProperties,
  };

  // Saved Porutham comparisons (new in v2)
  const sc = state.savedComparisons as { items?: unknown } | undefined;
  state.savedComparisons = {
    items: Array.isArray(sc?.items)
      ? sc!.items.filter((x) => x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string')
      : [],
  };

  return state;
}
