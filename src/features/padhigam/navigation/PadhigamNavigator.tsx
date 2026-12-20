import { HeaderBackButton, HeaderRightActions, navigateToMainHome } from '@core/navigation/HeaderActions';
import { headerStyle } from '@core/navigation/headerStyle';
import type { RootStackParamList } from '@core/navigation/types';
import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import PadhigamLibraryScreen from '../screens/PadhigamLibraryScreen';
import PadhigamReaderScreen from '../screens/PadhigamReaderScreen';
import type { PadhigamStackParamList } from './types';

const Stack = createNativeStackNavigator<PadhigamStackParamList>();

/** Entry point of the Padhigam feature; supports opening Library or jumping straight to Reader. */
export default function PadhigamNavigator() {
  const { t } = useTranslation('padhigam');
  const root = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const homeLabel = t('home.back', { ns: 'translation' });
  const prevLabel = t('common.previous', { ns: 'translation' });

  return (
    <Stack.Navigator screenOptions={headerStyle} initialRouteName="PadhigamLibrary">
      <Stack.Screen
        name="PadhigamLibrary"
        component={PadhigamLibraryScreen}
        options={{
          title: t('title'),
          headerLeft: () => (
            <HeaderBackButton
              label={homeLabel}
              onPress={() => (root.canGoBack() ? root.goBack() : root.navigate('Home'))}
            />
          ),
          ...(root.getState().index > 1
            ? {
                headerRight: () => (
                  <HeaderRightActions homeLabel={homeLabel} onHome={() => navigateToMainHome(root)} />
                ),
              }
            : {}),
        }}
      />
      <Stack.Screen
        name="PadhigamReader"
        component={PadhigamReaderScreen}
        options={({ navigation }) => {
          const hasFeatureBack = navigation.getState().index > 0;
          return {
            title: t('title'),
            headerLeft: () => (
              <HeaderBackButton
                label={prevLabel}
                onPress={() => {
                  if (hasFeatureBack) {
                    navigation.goBack();
                  } else if (root.canGoBack()) {
                    root.goBack();
                  } else {
                    root.navigate('Home');
                  }
                }}
              />
            ),
            headerRight: () => (
              <HeaderRightActions
                homeLabel={homeLabel}
                onHome={() => navigateToMainHome(root)}
                subHome={
                  !hasFeatureBack
                    ? {
                        icon: 'library-outline',
                        label: t('title'),
                        onPress: () => navigation.navigate('PadhigamLibrary'),
                      }
                    : undefined
                }
              />
            ),
          };
        }}
      />
    </Stack.Navigator>
  );
}
