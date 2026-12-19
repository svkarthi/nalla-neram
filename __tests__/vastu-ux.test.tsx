import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Linking } from 'react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

import '../src/core/i18n';
import i18n from '../src/core/i18n';
import profile from '../src/core/store/profileSlice';
import settings from '../src/core/store/settingsSlice';
import compass from '../src/features/vastu/store/compassSlice';
import plan, { placeRoom } from '../src/features/vastu/store/planSlice';
import * as headingHook from '../src/features/vastu/hooks/useHeading';
import CompassScreen from '../src/features/vastu/screens/CompassScreen';
import EntranceFinderScreen from '../src/features/vastu/screens/EntranceFinderScreen';
import GuideScreen from '../src/features/vastu/screens/GuideScreen';
import ReportScreen from '../src/features/vastu/screens/ReportScreen';
import { FACING_ORDER, FACING_WALLS } from '../src/features/vastu/data/entrances';
import { analyse } from '../src/features/vastu/utils/scoring';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock('../src/features/vastu/hooks/useHeading', () => ({
  useHeading: jest.fn(),
}));

jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn(),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

const makeStore = () => configureStore({ reducer: { settings, profile, plan, compass } });
const mockedHeading = headingHook.useHeading as jest.Mock;
const mockedPrint = Print.printToFileAsync as jest.Mock;
const mockedSharingAvailable = Sharing.isAvailableAsync as jest.Mock;
const mockedShare = Sharing.shareAsync as jest.Mock;

describe('Vastu UX polish', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ta');
    jest.clearAllMocks();
  });

  it('surfaces compass fallback guidance, accessibility, and settings actions', async () => {
    mockedHeading.mockReturnValue({
      heading: 45, source: 'magnetometer', accuracy: 1, available: true,
    });
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    try {
      await render(<Provider store={makeStore()}><CompassScreen /></Provider>);
      expect(screen.getByLabelText(/திசைகாட்டி — வடகிழக்கு.*45°/)).toBeTruthy();
      expect(screen.getByText('தொலைபேசியை தட்டையாகப் பிடித்து, மேல்பக்கம் முன்னோக்கி இருக்கட்டும்.')).toBeTruthy();
      expect(screen.getByText('அடிப்படை திசைகாட்டி சென்சார் பயன்பாட்டில் உள்ளது')).toBeTruthy();
      expect(screen.getByText('திசைகாட்டி துல்லியம் குறைவு. எண் 8 வடிவில் தொலைபேசியை அசைத்து சரிசெய்யவும்.')).toBeTruthy();
      const settingsButtons = screen.getAllByText('அமைப்புகளைத் திற');
      await fireEvent.press(settingsButtons[0]);
      expect(openSettings).toHaveBeenCalledTimes(1);
    } finally {
      openSettings.mockRestore();
    }
  });

  it('shows retry and settings actions when the compass sensor is unavailable', async () => {
    mockedHeading.mockReturnValue({
      heading: null, source: null, accuracy: null, available: false,
    });
    await render(<Provider store={makeStore()}><CompassScreen /></Provider>);
    expect(screen.getByText('இந்த சாதனத்தில் திசைகாட்டி சென்சார் கிடைக்கவில்லை.')).toBeTruthy();
    expect(screen.getByText('மீண்டும் சரிபார்')).toBeTruthy();
    expect(screen.getByText('அமைப்புகளைத் திற')).toBeTruthy();
  });

  it('shows all ideal directions and opens room guides from the Vastu guide', async () => {
    await render(<Provider store={makeStore()}><GuideScreen /></Provider>);
    const row = screen.getByLabelText(/^வரவேற்பறை.*சிறந்த திசைகள்: வடக்கு.*வட-வடமேற்கு/);
    expect(screen.getByText(/மேலும் 3/)).toBeTruthy();
    await fireEvent.press(row);
    expect(mockNavigate).toHaveBeenCalledWith('RoomDetail', { roomId: 'living' });
  });

  it('labels the report score, links findings, and exports a detailed PDF', async () => {
    mockedPrint.mockResolvedValue({ uri: 'file:///vastu.pdf' });
    mockedSharingAvailable.mockResolvedValue(true);
    mockedShare.mockResolvedValue(undefined);
    const store = makeStore();
    store.dispatch(placeRoom({ roomId: 'pooja', zone: 'SW' }));
    const analysis = analyse({ pooja: 'SW' });
    await render(<Provider store={store}><ReportScreen /></Provider>);
    expect(screen.getByLabelText(new RegExp(`^மதிப்பெண் 100 இல் ${analysis.score} —`))).toBeTruthy();
    expect(screen.getByText(/இதுவரை வைத்த அறைகளின் அடிப்படையில்/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/^பூஜை அறை · .* · /));
    expect(mockNavigate).toHaveBeenCalledWith('RoomDetail', { roomId: 'pooja' });
    await fireEvent.press(screen.getByLabelText(/^சமையலறை/));
    expect(mockNavigate).toHaveBeenCalledWith('RoomDetail', { roomId: 'kitchen' });
    await fireEvent.press(screen.getByText('PDF ஆகப் பகிர்'));
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockedPrint).toHaveBeenCalledTimes(1);
    expect(mockedPrint.mock.calls[0][0].html).toContain('<th>முடிவு</th>');
    expect(mockedPrint.mock.calls[0][0].html).toContain('<th>பரிகாரம் / குறிப்பு</th>');
    expect(mockedShare).toHaveBeenCalledWith('file:///vastu.pdf', { mimeType: 'application/pdf' });
  });

  it('validates 32-pada entrance data and supports switching facings and tapping cells', async () => {
    const codes = new Set<string>();
    for (const dir of FACING_ORDER) {
      const wall = FACING_WALLS[dir];
      expect(wall.padas).toHaveLength(8);
      expect(wall.padas.filter((p) => p.verdict === 'ucham').length).toBeGreaterThanOrEqual(2);
      for (const p of wall.padas) codes.add(p.code);
    }
    expect(codes.size).toBe(32);

    await render(<Provider store={makeStore()}><EntranceFinderScreen /></Provider>);
    expect(screen.getByText('E3 · ஜெயந்தன்')).toBeTruthy();
    await fireEvent.press(screen.getByText('தெற்கு'));
    expect(screen.getByText('S3 · விததன்')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/^S8 · ம்ருகன்/));
    expect(screen.getByText('S8 · ம்ருகன்')).toBeTruthy();
  });

  it('opens EntranceFinder from Guide screen', async () => {
    await render(<Provider store={makeStore()}><GuideScreen /></Provider>);
    await fireEvent.press(screen.getByLabelText('தலைவாசல் · உச்சம் / நீச்சம்'));
    expect(mockNavigate).toHaveBeenCalledWith('EntranceFinder');
  });
});
