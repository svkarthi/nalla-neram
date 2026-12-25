import { headerStyle, stackTransitionOptions } from '@core/navigation/headerStyle';
import { useTheme } from '@core/themeContext';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import PadhigamLibraryScreen from '../screens/PadhigamLibraryScreen';
import PadhigamReaderScreen from '../screens/PadhigamReaderScreen';
import type { PadhigamStackParamList } from './types';

const Stack = createNativeStackNavigator<PadhigamStackParamList>();

/** Entry point of the Padhigam feature; supports opening Library or jumping straight to Reader. */
export default function PadhigamNavigator() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{ ...headerStyle, ...stackTransitionOptions(colors.bg), headerShown: false }}
      initialRouteName="PadhigamLibrary"
    >
      <Stack.Screen name="PadhigamLibrary" component={PadhigamLibraryScreen} />
      <Stack.Screen name="PadhigamReader" component={PadhigamReaderScreen} />
    </Stack.Navigator>
  );
}
