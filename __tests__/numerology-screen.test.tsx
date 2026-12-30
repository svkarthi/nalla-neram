import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Provider } from 'react-redux';

import i18n from '../src/core/i18n';
import profile from '../src/core/store/profileSlice';
import settings, { setLanguage } from '../src/core/store/settingsSlice';
import NumerologyScreen from '../src/features/numerology/screens/NumerologyScreen';

jest.mock('@core/utils/haptics', () => ({
  hapticTap: jest.fn(),
  hapticSuccess: jest.fn(),
}));

const makeStore = (lang: 'ta' | 'en' = 'en') => {
  const s = configureStore({ reducer: { settings, profile } });
  s.dispatch(setLanguage(lang));
  return s;
};

const renderScreen = (lang: 'ta' | 'en' = 'en') =>
  render(
    <Provider store={makeStore(lang)}>
      <NumerologyScreen />
    </Provider>,
  );

describe('NumerologyScreen interactions', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('preserves tab inputs and syncs Chaldean/Pythagorean across Name and Other', async () => {
    await renderScreen();

    // Enter name in Name tab
    const nameInput = screen.getByLabelText('Name (in English letters)');
    await fireEvent.changeText(nameInput, 'Karthi');
    expect(screen.getByText(/Compound: 15 → Single digit: 6/)).toBeTruthy();

    // Switch to Other and enter 12S -> method selector appears and defaults to Chaldean (6)
    await fireEvent.press(screen.getByText('Other'));
    const otherInput = screen.getByLabelText('Phone / Door / Lucky numbers');
    await fireEvent.changeText(otherInput, '12S');
    expect(screen.getByText(/Compound: 6 → Single digit: 6/)).toBeTruthy();
    expect(screen.getByText('Pythagorean')).toBeTruthy();

    // Switch method to Pythagorean in Other -> updates 12S to 4
    await fireEvent.press(screen.getByText('Pythagorean'));
    expect(screen.getByText(/Compound: 4 → Single digit: 4/)).toBeTruthy();

    // Return to Name -> Karthi is preserved and now uses Pythagorean (31 -> 4)
    await fireEvent.press(screen.getByText('Name'));
    expect(screen.getByText(/Compound: 31 → Single digit: 4/)).toBeTruthy();
  });

  it('withholds stale results on invalid Name, Vehicle, and Other inputs', async () => {
    await renderScreen();

    const nameInput = screen.getByLabelText('Name (in English letters)');
    await fireEvent.changeText(nameInput, 'Karthi');
    expect(screen.getByText(/Compound: 15/)).toBeTruthy();

    // Digits in name clear stale result and explain error
    await fireEvent.changeText(nameInput, 'A1');
    expect(screen.queryByText(/Compound: 15/)).toBeNull();
    expect(screen.getByText(/Digits \(0–9\) are not allowed/)).toBeTruthy();

    // Mixed script in name withholds result
    await fireEvent.changeText(nameInput, 'A. K. தமிழன்');
    expect(screen.getByText(/full name in English letters/)).toBeTruthy();

    // Vehicle: TN 09 AB 0000 suppresses planet & match instead of falling back to full plate
    await fireEvent.press(screen.getByText('Vehicle'));
    const vehicleInput = screen.getByLabelText('Vehicle registration number');
    await fireEvent.changeText(vehicleInput, 'TN 09 AB 0000');
    expect(screen.getByText(/Final digits \(0000\) have no 1–9/)).toBeTruthy();
    expect(screen.queryByText(/Compound: 21/)).toBeNull();

    // Valid vehicle shows final digits basis and distinct breakdown
    await fireEvent.changeText(vehicleInput, 'TN 09 AB 1234');
    expect(screen.getByText(/Planet & match based on final digits \(1234\)/)).toBeTruthy();
    expect(screen.getByText(/Compound: 10 → Single digit: 1/)).toBeTruthy();

    // Short serial keeps RTO separate: TN 01 23 -> 23 -> 5
    await fireEvent.changeText(vehicleInput, 'TN 01 23');
    expect(screen.getByText(/Planet & match based on final digits \(23\)/)).toBeTruthy();
    expect(screen.getByText(/Compound: 5 → Single digit: 5/)).toBeTruthy();

    // Short all-zero serial TN 01 000 suppresses planet & match
    await fireEvent.changeText(vehicleInput, 'TN 01 000');
    expect(screen.getByText(/Final digits \(000\) have no 1–9/)).toBeTruthy();

    // Ambiguous state-spaced plate TN 01123 & TN 01000 clear stale result and request clarification
    await fireEvent.changeText(vehicleInput, 'TN 01 23');
    expect(screen.getByText(/Compound: 5 → Single digit: 5/)).toBeTruthy();
    await fireEvent.changeText(vehicleInput, 'TN 01123');
    expect(screen.queryByText(/Compound: 5/)).toBeNull();
    expect(screen.getByText(/separate the serial with a space\/hyphen/)).toBeTruthy();

    await fireEvent.changeText(vehicleInput, 'TN 01000');
    expect(screen.getByText(/separate the serial with a space\/hyphen/)).toBeTruthy();

    // Incomplete plate TN 01 requests missing registration serial
    await fireEvent.changeText(vehicleInput, 'TN 01');
    expect(screen.getByText(/Registration serial number is missing/)).toBeTruthy();

    // Correcting back to TN 01 123 restores 123 -> 6
    await fireEvent.changeText(vehicleInput, 'TN 01 123');
    expect(screen.getByText(/Planet & match based on final digits \(123\)/)).toBeTruthy();
    expect(screen.getByText(/Compound: 6 → Single digit: 6/)).toBeTruthy();

    // Attached-letter split serials clear previous result, planet, breakdown, and birth-date match
    await fireEvent.press(screen.getByText('Select birth date'));
    await fireEvent.press(screen.getByText('Apply'));
    await fireEvent.changeText(vehicleInput, 'TN01AB1234');
    expect(screen.getByText(/Compound: 10 → Single digit: 1/)).toBeTruthy();
    expect(screen.getByText(/Match with Birth Date:/)).toBeTruthy();

    for (const invalidAttached of ['TN 01 AB12 34', 'TN01AB12-34', 'TN 01 AB1234 5', 'TN 01 AB 12 34']) {
      await fireEvent.changeText(vehicleInput, invalidAttached);
      expect(screen.queryByText(/Compound: 10/)).toBeNull();
      expect(screen.queryByText(/Match with Birth Date:/)).toBeNull();
      expect(screen.getByText(/single group of 1 to 4 digits/)).toBeTruthy();
    }

    // Correcting back to TN01AB1234 restores 10 -> 1 and birth-date match
    await fireEvent.changeText(vehicleInput, 'TN01AB1234');
    expect(screen.getByText(/Compound: 10 → Single digit: 1/)).toBeTruthy();
    expect(screen.getByText(/Match with Birth Date:/)).toBeTruthy();

    // Unsupported dot/slash separators show aligned message
    await fireEvent.changeText(vehicleInput, 'TN.09/AB1234');
    expect(screen.getByText(/spaces, or hyphens \(-\) only/)).toBeTruthy();

    // Overlong & split serials clear previous valid result, planet, breakdown, and match
    await fireEvent.changeText(vehicleInput, 'TN 01 AB 1234');
    expect(screen.getByText(/Compound: 10 → Single digit: 1/)).toBeTruthy();

    await fireEvent.changeText(vehicleInput, 'TN 01 AB 12345');
    expect(screen.queryByText(/Compound: 10/)).toBeNull();
    expect(screen.queryByText(/Planet & match based on final digits/)).toBeNull();
    expect(screen.getByText(/Serial number must be 1 to 4 digits/)).toBeTruthy();

    await fireEvent.changeText(vehicleInput, 'TN 01 1234');
    expect(screen.getByText(/Compound: 10 → Single digit: 1/)).toBeTruthy();

    await fireEvent.changeText(vehicleInput, 'TN 01 12 34');
    expect(screen.queryByText(/Compound: 10/)).toBeNull();
    expect(screen.queryByText(/Planet & match based on final digits/)).toBeNull();
    expect(screen.getByText(/single group of 1 to 4 digits/)).toBeTruthy();

    // Under Pythagorean as well, both errors clear stale results and correcting restores 10 -> 1
    await fireEvent.press(screen.getByText('Pythagorean'));
    await fireEvent.changeText(vehicleInput, 'TN 01 AB 1234');
    expect(screen.getByText(/Compound: 10 → Single digit: 1/)).toBeTruthy();
    await fireEvent.changeText(vehicleInput, 'TN 01 AB 12345');
    expect(screen.queryByText(/Compound: 10/)).toBeNull();
    expect(screen.getByText(/Serial number must be 1 to 4 digits/)).toBeTruthy();
    await fireEvent.changeText(vehicleInput, 'TN 01 12 34');
    expect(screen.queryByText(/Compound: 10/)).toBeNull();
    expect(screen.getByText(/single group of 1 to 4 digits/)).toBeTruthy();
    await fireEvent.changeText(vehicleInput, 'TN 01 1234');
    expect(screen.getByText(/Compound: 10 → Single digit: 1/)).toBeTruthy();
  });

  it('applies, cancels, clears, and reopens the birth date picker cleanly', async () => {
    await renderScreen();

    await fireEvent.changeText(screen.getByLabelText('Name (in English letters)'), 'Karthi');
    await fireEvent.press(screen.getByText('Select birth date'));

    // Default draft is 15 Jan 1995 -> Apply saves it
    await fireEvent.press(screen.getByText('Apply'));
    expect(screen.getByText('15 Jan 1995')).toBeTruthy();
    expect(screen.getByText(/Match with Birth Date:/)).toBeTruthy();

    // Reopen, pick day 20, then Cancel -> stays 15 Jan 1995
    await fireEvent.press(screen.getByText('15 Jan 1995'));
    await fireEvent.press(screen.getByText('20'));
    await fireEvent.press(screen.getByText('Cancel'));
    expect(screen.getByText('15 Jan 1995')).toBeTruthy();

    // Clear removes comparison while preserving Name input
    await fireEvent.press(screen.getByText('Clear'));
    expect(screen.getByText('Select birth date')).toBeTruthy();
    expect(screen.getByText(/Compound: 15 → Single digit: 6/)).toBeTruthy();
  });

  it('opens and closes the bilingual calculation guide sheet', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByLabelText('How numerology is calculated'));
    expect(screen.getByText('How Numerology Works')).toBeTruthy();
    await fireEvent.press(screen.getByText('Close'));
  });
});
