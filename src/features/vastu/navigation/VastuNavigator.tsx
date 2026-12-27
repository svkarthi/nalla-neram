import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { IconName } from '@core/components/ui';
import { HeaderBackButton, HeaderRightActions, navigateToMainHome } from '@core/navigation/HeaderActions';
import { headerStyle, stackTransitionOptions } from '@core/navigation/headerStyle';
import type { RootStackParamList } from '@core/navigation/types';
import { useAndroidInsets } from '@core/hooks/useContentDimensions';
import { fonts } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import CompassScreen from '../screens/CompassScreen';
import EntranceFinderScreen from '../screens/EntranceFinderScreen';
import HomeChecklistScreen from '../screens/HomeChecklistScreen';
import PlotGuideScreen from '../screens/PlotGuideScreen';
import { ManaiyadiScreen, VastuDaysScreen } from '../screens/TraditionalTools';
import GuideScreen from '../screens/GuideScreen';
import PlanScreen from '../screens/PlanScreen';
import ReportScreen from '../screens/ReportScreen';
import RoomDetailScreen from '../screens/RoomDetailScreen';
import type { VastuStackParamList, VastuTabParamList } from './types';

const Stack = createNativeStackNavigator<VastuStackParamList>();
const Tab = createBottomTabNavigator<VastuTabParamList>();

const TAB_ICONS: Record<keyof VastuTabParamList, { active: IconName; inactive: IconName }> = {
  Compass: { active: 'compass', inactive: 'compass-outline' },
  Guide: { active: 'book-open-variant', inactive: 'book-open-outline' },
  Plan: { active: 'floor-plan', inactive: 'floor-plan' },
  Report: { active: 'chart-donut', inactive: 'chart-donut' },
};

function Tabs() {
  const { t } = useTranslation('vastu');
  const { colors } = useTheme();
  const { bottom } = useAndroidInsets();
  const root = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const titles: Record<keyof VastuTabParamList, string> = {
    Compass: t('tabs.compass'),
    Guide: t('tabs.guide'),
    Plan: t('tabs.plan'),
    Report: t('tabs.report'),
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...headerStyle,
        title: titles[route.name],
        headerLeft: () => (
          <HeaderBackButton
            label={t('home.back', { ns: 'translation' })}
            onPress={() => (root.canGoBack() ? root.goBack() : root.navigate('Home'))}
          />
        ),
        ...(root.getState().index > 1
          ? {
              headerRight: () => (
                <HeaderRightActions
                  homeLabel={t('home.back', { ns: 'translation' })}
                  onHome={() => navigateToMainHome(root)}
                />
              ),
            }
          : {}),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, marginBottom: 0 },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 64 + bottom,
          paddingTop: 4,
          paddingBottom: 8 + bottom,
        },
        tabBarIcon: ({ focused, color }) => (
          <MaterialCommunityIcons
            name={focused ? TAB_ICONS[route.name].active : TAB_ICONS[route.name].inactive}
            size={23}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Compass" component={CompassScreen} />
      <Tab.Screen name="Guide" component={GuideScreen} />
      <Tab.Screen name="Plan" component={PlanScreen} />
      <Tab.Screen name="Report" component={ReportScreen} />
    </Tab.Navigator>
  );
}

/** Entry point of the Vastu feature; registered once in the root navigator. */
export default function VastuNavigator() {
  const { t } = useTranslation('vastu');
  const { colors } = useTheme();
  const root = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const homeLabel = t('home.back', { ns: 'translation' });

  return (
    <Stack.Navigator
      screenOptions={({ navigation, route }) => {
        const depth = navigation.getState().index;
        return {
          ...headerStyle,
          ...stackTransitionOptions(colors.bg),
          ...(route.name !== 'VastuTabs'
            ? {
                headerRight: () => (
                  <HeaderRightActions
                    homeLabel={homeLabel}
                    onHome={() => navigateToMainHome(root)}
                    subHome={
                      depth > 1
                        ? {
                            icon: 'compass-outline',
                            label: t('tabs.compass'),
                            onPress: () => navigation.popToTop(),
                          }
                        : undefined
                    }
                  />
                ),
              }
            : {}),
        };
      }}
    >
      <Stack.Screen name="VastuTabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="Manaiyadi" component={ManaiyadiScreen} options={{ title: t('traditional.manaiyadi') }} />
      <Stack.Screen
        name="VastuDays"
        component={VastuDaysScreen}
        options={{
          title: t('traditional.vastuDays'),
          headerTitleStyle: { fontFamily: fonts.bold, fontSize: 15, color: colors.heroText },
        }}
      />
      <Stack.Screen name="EntranceFinder" component={EntranceFinderScreen} options={{ title: t('entrance.title') }} />
      <Stack.Screen
        name="PlotGuide"
        component={PlotGuideScreen}
        options={{
          title: t('plot.title'),
          headerTitleStyle: { fontFamily: fonts.bold, fontSize: 15, color: colors.heroText },
        }}
      />
      <Stack.Screen
        name="HomeChecklist"
        component={HomeChecklistScreen}
        options={{
          title: t('guide.checklistShort'),
          headerTitleStyle: { fontFamily: fonts.bold, fontSize: 15, color: colors.heroText },
        }}
      />
      <Stack.Screen name="RoomDetail" component={RoomDetailScreen} />
    </Stack.Navigator>
  );
}
