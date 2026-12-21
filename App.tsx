import { NotoSansTamil_400Regular } from '@expo-google-fonts/noto-sans-tamil/400Regular';
import { NotoSansTamil_700Bold } from '@expo-google-fonts/noto-sans-tamil/700Bold';
import { useFonts } from 'expo-font';
import { setNotificationHandler } from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, Alert, AppState, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import i18n from './src/core/i18n/index';
import { usePlace } from './src/core/hooks/usePlace';
import { syncReminders } from './src/core/utils/reminders';
import RootNavigator from './src/core/navigation/RootNavigator';
import { persistor, store } from './src/core/store/index';
import { pendingBookings } from './src/features/vastu/utils/reminders';
import { setVastuReminders } from './src/core/store/settingsSlice';
import { useAppDispatch, useAppSelector } from './src/core/store/hooks';
import { colors } from './src/core/theme';
import { ThemeProvider, useTheme } from './src/core/themeContext';
import { syncWidgetSnapshot } from './src/features/nalla-neram/widgetSnapshot';

if (Platform.OS !== 'web') {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }),
  });
}

/** Keeps i18next in step with the persisted language setting. */
function LanguageSync() {
  const language = useAppSelector((s) => s.settings.language);
  useEffect(() => {
    void i18n.changeLanguage(language);
  }, [language]);
  return null;
}

/** Keeps the offline widget snapshot cache fresh when city, language, basis, or foreground state changes (N1). */
function WidgetSnapshotSync() {
  const place = usePlace();
  const language = useAppSelector((s) => s.settings.language);
  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';

  useEffect(() => {
    const refresh = () => {
      void syncWidgetSnapshot(place, language, basis);
    };
    refresh();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => listener.remove();
  }, [place, language, basis]);

  return null;
}

function ReminderSync() {
  const dispatch = useAppDispatch();
  const place = usePlace();
  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';
  const { language, reminders, vastuReminders, reminderDays, morningSummary, morningMinutes = 420, summaryRahu = true } = useAppSelector((s) => s.settings);
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const morning = morningSummary ? { minutes: morningMinutes, rahu: summaryRahu, basis } : undefined;
    const hasAlerts = reminders || morning || vastuReminders?.length;
    let active = true;
    const refresh = () => {
      if (vastuReminders?.length) {
        const upcoming = pendingBookings(vastuReminders, Date.now());
        if (upcoming.length !== vastuReminders.length || upcoming.some((item, i) => item !== vastuReminders[i])) {
          dispatch(setVastuReminders(upcoming));
          return;
        }
      }
      void syncReminders(reminders, place, birthRashi, language, reminderDays ?? [], morning, vastuReminders).catch(() => {
        if (active) Alert.alert(i18n.t('settings.alertError'));
      });
    };
    refresh();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active' && hasAlerts) refresh();
    });
    const timer = hasAlerts ? setInterval(refresh, 24 * 3600000) : undefined;
    return () => {
      active = false;
      listener.remove();
      clearInterval(timer);
    };
  }, [dispatch, reminders, vastuReminders, place, birthRashi, language, reminderDays, morningSummary, morningMinutes, summaryRahu, basis]);
  return null;
}

function ThemedShell({ children }: { children: ReactNode }) {
  const { colors: themeColors } = useTheme();
  return (
    <GestureHandlerRootView
      style={[
        styles.root,
        { backgroundColor: Platform.OS === 'web' ? themeColors.webCanvas : themeColors.bg },
      ]}
    >
      <View
        style={
          Platform.OS === 'web'
            ? [styles.webShell, { backgroundColor: themeColors.bg }]
            : styles.fill
        }
      >
        {children}
        <StatusBar style="light" />
      </View>
    </GestureHandlerRootView>
  );
}

const Loading = (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
    <ActivityIndicator color={colors.primary} size="large" />
  </View>
);

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ NotoSansTamil_400Regular, NotoSansTamil_700Bold });

  if (!fontsLoaded && !fontError) return Loading;

  return (
    <Provider store={store}>
      <PersistGate loading={Loading} persistor={persistor}>
        <ThemeProvider>
          <SafeAreaProvider>
            <LanguageSync />
            <WidgetSnapshotSync />
            <ReminderSync />
            <ThemedShell>
              <RootNavigator />
            </ThemedShell>
          </SafeAreaProvider>
        </ThemeProvider>
      </PersistGate>
    </Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fill: { flex: 1 },
  webShell: {
    flex: 1,
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    boxShadow: '0 0 32px rgba(45, 22, 16, 0.12)',
  },
});
