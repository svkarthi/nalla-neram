import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import {
  FLUSH,
  PAUSE,
  PERSIST,
  persistReducer,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
  type PersistedState,
} from 'redux-persist';

import padhigam from '../../features/padhigam/store/padhigamSlice';
import savedComparisons from '../../features/porutham/store/savedComparisonsSlice';
import compass from '../../features/vastu/store/compassSlice';
import plan from '../../features/vastu/store/planSlice';
import { migratePersistedState } from './migrations';
import profile from './profileSlice';
import settings from './settingsSlice';

const rootReducer = combineReducers({
  settings,
  profile,
  plan,
  compass,
  padhigam,
  savedComparisons,
});

const persistedReducer = persistReducer(
  {
    key: 'utility-root',
    version: 2,
    storage: AsyncStorage,
    whitelist: ['settings', 'profile', 'plan', 'compass', 'padhigam', 'savedComparisons'],
    migrate: async (state: PersistedState) =>
      migratePersistedState(state as Record<string, unknown> | undefined) as PersistedState,
  },
  rootReducer,
);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefault) =>
    getDefault({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;
