import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Provider } from 'react-redux';

import { RULEBOOK_SECTIONS } from '../src/core/data/rulebook';
import i18n from '../src/core/i18n';
import RulebookScreen from '../src/core/screens/RulebookScreen';
import profileReducer from '../src/core/store/profileSlice';
import settingsReducer from '../src/core/store/settingsSlice';

function makeStore(language: 'ta' | 'en' = 'ta') {
  return configureStore({
    reducer: { settings: settingsReducer, profile: profileReducer },
    preloadedState: {
      settings: {
        language,
        voice: false,
        reminders: false,
        reminderDays: [],
        vastuReminders: [],
        morningSummary: false,
        morningMinutes: 420,
        summaryRahu: true,
        plannerView: 'list' as const,
        themeMode: 'light' as const,
        seniorMode: false,
        onboardingDismissed: false,
        favorites: [] as string[],
      },
    },
  });
}

describe('RulebookScreen (Calculation Guide & Sources)', () => {
  afterAll(async () => {
    await i18n.changeLanguage('ta');
  });

  it('renders all 8 calculation sections in Tamil and toggles Expand All / Collapse All', async () => {
    await i18n.changeLanguage('ta');
    await render(
      <Provider store={makeStore('ta')}>
        <RulebookScreen />
      </Provider>,
    );

    expect(RULEBOOK_SECTIONS).toHaveLength(8);
    expect(screen.getByText('கணக்கீட்டு விதிகள் & ஆதாரங்கள்')).toBeTruthy();
    expect(screen.getByText('திருக்கணித பஞ்சாங்கம் & வானியல்')).toBeTruthy();

    await fireEvent.press(screen.getByText('அனைத்தையும் விரிக்க'));
    expect(screen.getAllByText('ஆதாரங்கள் & முறை')).toHaveLength(8);

    await fireEvent.press(screen.getByText('அனைத்தையும் சுருக்குக'));
    expect(screen.queryByText('ஆதாரங்கள் & முறை')).toBeNull();
  });

  it('renders full English calculation guide & sources', async () => {
    await i18n.changeLanguage('en');
    await render(
      <Provider store={makeStore('en')}>
        <RulebookScreen />
      </Provider>,
    );

    expect(screen.getByText('Calculation Guide & Sources')).toBeTruthy();
    expect(screen.getByText('Thirukanitha Panchangam & Astronomy')).toBeTruthy();
    await fireEvent.press(screen.getByText('Expand all'));
    expect(screen.getAllByText('Sources & Basis')).toHaveLength(8);
  });
});
