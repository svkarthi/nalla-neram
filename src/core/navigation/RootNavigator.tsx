import { Ionicons } from '@expo/vector-icons';
import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect, useRef } from 'react';
import { AppState, Image, NativeModules, Platform, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import TamilDateFinderScreen from '../../features/anniversary/screens/TamilDateFinderScreen';
import BirthStarScreen from '../../features/birth-star/screens/BirthStarScreen';
import NallaNaalScreen from '../../features/nalla-naal/screens/NallaNaalScreen';
import NallaNeramScreen from '../../features/nalla-neram/screens/NallaNeramScreen';
import NumerologyScreen from '../../features/numerology/screens/NumerologyScreen';
import PadhigamNavigator from '../../features/padhigam/navigation/PadhigamNavigator';
import PoruthamScreen from '../../features/porutham/screens/PoruthamScreen';
import RasiPalanScreen from '../../features/rasi-palan/screens/RasiPalanScreen';
import VastuNavigator from '../../features/vastu/navigation/VastuNavigator';
import AllToolsScreen from '../screens/AllToolsScreen';
import GlossaryScreen from '../screens/GlossaryScreen';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RulebookScreen from '../screens/RulebookScreen';
import SearchScreen from '../screens/SearchScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { fonts } from '../theme';
import { useTheme } from '../themeContext';
import { HeaderRightActions, navigateToMainHome, WrappingHeaderTitle } from './HeaderActions';
import { stackTransitionOptions } from './headerStyle';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const HEADER_ICON = require('../../../assets/header-icon.png');

/** Add a new feature by registering its navigator here and in `features/registry.ts` / `destinations.ts`. */
export default function RootNavigator() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const widgetRequestRef = useRef(0);

  const openPendingWidgetDate = () => {
    if (Platform.OS !== 'android') return;
    const mod = NativeModules.NallaNeramWidget as { consumePendingDate?: () => Promise<string | null> } | undefined;
    if (!mod?.consumePendingDate) return;
    void mod
      .consumePendingDate()
      .then((dateKey) => {
        if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !navigationRef.isReady()) return;
        const [y, m, d] = dateKey.split('-').map(Number);
        widgetRequestRef.current += 1;
        navigationRef.navigate('NallaNeram', { date: { y, m, d }, requestId: widgetRequestRef.current });
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') openPendingWidgetDate();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.bg,
      primary: colors.primary,
      card: colors.card,
      text: colors.text,
      border: colors.border,
    },
  };

  const themedHeader = {
    headerStyle: {
      backgroundColor: colors.heroBg,
      borderBottomWidth: 2,
      borderBottomColor: colors.heroAccent,
    },
    headerTitleStyle: { fontFamily: fonts.bold, color: colors.heroText },
    headerTintColor: colors.heroText,
    headerShadowVisible: false,
  };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} onReady={openPendingWidgetDate}>
      <Stack.Navigator
        screenOptions={({ navigation, route }) => {
          const depth = navigation.getState().index;
          return {
            ...themedHeader,
            ...stackTransitionOptions(colors.bg),
            ...(route.name !== 'Home' && depth > 1
              ? {
                  headerRight: () => (
                    <HeaderRightActions
                      homeLabel={t('home.back')}
                      onHome={() => navigateToMainHome(navigation)}
                    />
                  ),
                }
              : {}),
          };
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={({ navigation }) => ({
            title: t('home.title'),
            headerTitleAlign: 'left',
            headerTitle: () => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Image
                  source={HEADER_ICON}
                  accessible={false}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: 'rgba(255, 212, 121, 0.75)',
                  }}
                />
                <View>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: fonts.bold,
                      fontSize: 17,
                      lineHeight: 22,
                      color: colors.heroText,
                    }}
                  >
                    {t('home.title')}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: fonts.bold,
                      fontSize: 11,
                      lineHeight: 15,
                      color: colors.heroAccent,
                    }}
                  >
                    {t('home.back')}
                  </Text>
                </View>
              </View>
            ),
            headerRight: () => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('home.openSearch')}
                  onPress={() => navigation.navigate('Search')}
                  hitSlop={10}
                  style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1, paddingHorizontal: 4 })}
                >
                  <Ionicons name="search-outline" size={22} color={colors.heroText} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('home.openSettings')}
                  onPress={() => navigation.navigate('Settings')}
                  hitSlop={10}
                  style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1, paddingHorizontal: 4 })}
                >
                  <Ionicons name="settings-outline" size={23} color={colors.heroText} />
                </Pressable>
              </View>
            ),
          })}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: t('settings.title'), animation: 'fade_from_bottom' }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile.title'), animation: 'fade_from_bottom' }} />
        <Stack.Screen name="Rulebook" component={RulebookScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Glossary" component={GlossaryScreen} options={{ title: t('terms.title') }} />
        <Stack.Screen name="Search" component={SearchScreen} options={{ title: t('search.title'), animation: 'fade_from_bottom' }} />
        <Stack.Screen name="AllTools" component={AllToolsScreen} options={{ title: t('search.tools') }} />
        <Stack.Screen name="Vastu" component={VastuNavigator} options={{ headerShown: false }} />
        <Stack.Screen
          name="NallaNeram"
          component={NallaNeramScreen}
          options={{ title: t('detailTitle', { ns: 'nallaNeram' }) }}
        />
        <Stack.Screen
          name="NallaNaal"
          component={NallaNaalScreen}
          options={({ route }) => ({
            headerTitle: route.params?.initialFilter === 'holidays' ? WrappingHeaderTitle : undefined,
            title:
              route.params?.initialFilter === 'viratham'
                ? t('virathamTitle', { ns: 'nallaNaal' })
                : route.params?.initialFilter === 'holidays'
                  ? t('holidaysTitle', { ns: 'nallaNaal' })
                  : t('title', { ns: 'nallaNaal' }),
          })}
        />
        <Stack.Screen name="RasiPalan" component={RasiPalanScreen} options={{ title: t('title', { ns: 'rasiPalan' }) }} />
        <Stack.Screen name="Porutham" component={PoruthamScreen} options={{ title: t('title', { ns: 'porutham' }) }} />
        <Stack.Screen name="BirthStar" component={BirthStarScreen} options={{ title: t('title', { ns: 'birthStar' }) }} />
        <Stack.Screen name="TamilDateFinder" component={TamilDateFinderScreen} options={{ title: t('title', { ns: 'anniversary' }) }} />
        <Stack.Screen name="Numerology" component={NumerologyScreen} options={{ title: t('title', { ns: 'numerology' }) }} />
        <Stack.Screen name="Padhigam" component={PadhigamNavigator} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
