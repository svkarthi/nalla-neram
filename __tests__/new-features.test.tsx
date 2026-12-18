import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, Share } from 'react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

import '../src/core/i18n';
import i18n from '../src/core/i18n';
import { brahmaMuhurtham } from '../src/core/astro/dayparts';
import { dayYoga } from '../src/core/astro/dayExtras';
import { daySummary } from '../src/core/astro/panchang';
import { nearestPlace, placeById } from '../src/core/astro/places';
import { specialDays, type SpecialId } from '../src/core/astro/specialDays';
import ObservanceIcon, { primaryObservance } from '../src/core/components/ObservanceIcon';
import profile from '../src/core/store/profileSlice';
import * as nowHook from '../src/core/hooks/useNow';
import * as weddingEngine from '../src/features/porutham/muhurtham';
import settings, { setPlannerView } from '../src/core/store/settingsSlice';
import compass from '../src/features/vastu/store/compassSlice';
import plan from '../src/features/vastu/store/planSlice';
import { computeBirthStar } from '../src/features/birth-star/logic';
import * as reminderUtils from '../src/core/utils/reminders';
import { ManaiyadiScreen, VastuDaysScreen } from '../src/features/vastu/screens/TraditionalTools';
import { ROOMS } from '../src/features/vastu/data/rooms';
import BirthStarScreen from '../src/features/birth-star/screens/BirthStarScreen';
import NallaNaalScreen from '../src/features/nalla-naal/screens/NallaNaalScreen';
import NallaNeramScreen from '../src/features/nalla-neram/screens/NallaNeramScreen';
import { evaluatePorutham } from '../src/features/porutham/logic';
import PoruthamScreen from '../src/features/porutham/screens/PoruthamScreen';

const makeStore = () => configureStore({ reducer: { settings, profile, plan, compass } });

describe('new features logic', () => {
  it('evaluates 10 Porutham and flags Rajju mismatch', () => {
    const good = evaluatePorutham(3, 1, 20, 9); // Rohini (Rishabha) + Uthiradam (Makara)
    expect(good.items).toHaveLength(10);
    expect(good.score).toBeGreaterThanOrEqual(7);
    expect(['good', 'excellent']).toContain(good.verdict);

    const sameRajju = evaluatePorutham(0, 0, 8, 3); // Ashwini + Ayilyam (both Paada rajju)
    expect(sameRajju.items.find((i) => i.id === 'rajju')?.status).toBe('bad');
    expect(sameRajju.verdict).toBe('avoid');
  });

  it('computes valid Birth Star, Pada, Rashi and Lagna', () => {
    const res = computeBirthStar({ y: 1995, m: 1, d: 15 }, 9, 30, placeById('chennai'));
    expect(res.nakshatra).toBeGreaterThanOrEqual(0);
    expect(res.nakshatra).toBeLessThan(27);
    expect(res.pada).toBeGreaterThanOrEqual(1);
    expect(res.pada).toBeLessThanOrEqual(4);
    expect(res.rashi).toBeGreaterThanOrEqual(0);
    expect(res.rashi).toBeLessThan(12);
    expect(res.lagna).toBeGreaterThanOrEqual(0);
    expect(res.lagna).toBeLessThan(12);
  });

  it('finds nearest city from GPS coordinates including diaspora hubs', () => {
    expect(nearestPlace(13.08, 80.27).id).toBe('chennai');
    expect(nearestPlace(51.5, -0.12).id).toBe('london');
    expect(nearestPlace(43.65, -79.38).id).toBe('toronto');
    expect(nearestPlace(-33.86, 151.2).id).toBe('sydney');
  });

  it('computes Brahma Muhurtham as 96 to 48 minutes before local sunrise', () => {
    const sunrise = new Date('2026-01-14T00:30:00Z'); // 6:00 AM IST
    const bm = brahmaMuhurtham(sunrise);
    expect((sunrise.getTime() - bm.start) / 60_000).toBe(96);
    expect((sunrise.getTime() - bm.end) / 60_000).toBe(48);
    expect((bm.end - bm.start) / 60_000).toBe(48);
  });

  it('computes Amirtha / Siddha / Marana Yogam and detects Ekadashi', () => {
    expect(dayYoga(0, 0)).toBe('siddha'); // Sunday + Ashwini (Thirukanitha)
    expect(dayYoga(0, 12)).toBe('amirtha'); // Sunday + Hastham
    expect(dayYoga(0, 1)).toBe('marana'); // Sunday + Bharani
    // Verify Ekadashi occurs at least twice in a 31-day month
    const chennai = placeById('chennai');
    let ekadashiCount = 0;
    for (let d = 1; d <= 31; d++) {
      if (specialDays(daySummary({ y: 2026, m: 1, d }, chennai)).some((s) => s.id === 'ekadashi')) {
        ekadashiCount++;
      }
    }
    expect(ekadashiCount).toBeGreaterThanOrEqual(2);
  });
});

describe('new feature screens', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ta');
  });

  it('leaves Vastu bookings empty after permission denial', async () => {
    const store = makeStore();
    const permission = jest.spyOn(reminderUtils, 'allowReminders').mockResolvedValue(false);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    try {
      await render(<Provider store={store}><VastuDaysScreen /></Provider>);
      await fireEvent.press(screen.getAllByText('நினைவூட்டு').at(-1)!);
      await fireEvent.press(screen.getByText(/ஒரு மணி நேரம் முன்பு ·/));
      expect(store.getState().settings.vastuReminders).toEqual([]);
      expect(alert).toHaveBeenCalledWith(i18n.t('settings.alertError'));
    } finally {
      permission.mockRestore();
      alert.mockRestore();
    }
  });

  it('books both Vastu alerts and removes them without requesting permission again', async () => {
    const store = makeStore();
    const permission = jest.spyOn(reminderUtils, 'allowReminders').mockResolvedValue(true);
    try {
      await render(<Provider store={store}><VastuDaysScreen /></Provider>);
      await fireEvent.press(screen.getAllByText('நினைவூட்டு').at(-1)!);
      expect(permission).not.toHaveBeenCalled();
      await fireEvent.press(screen.getByText('இரண்டு நேரங்களிலும்'));
      expect(store.getState().settings.vastuReminders).toMatchObject([{ basis: 'sunrise', lead: 'both' }]);
      await fireEvent.press(screen.getByText(/சேமித்த நினைவூட்டல்கள் \(1\)/));
      await fireEvent.press(screen.getByRole('button', { name: /^இரண்டு நேரங்களிலும் ·/ }));
      await fireEvent.press(screen.getByText('நினைவூட்டலை நீக்கு'));
      expect(store.getState().settings.vastuReminders).toEqual([]);
      expect(permission).toHaveBeenCalledTimes(1);
    } finally {
      permission.mockRestore();
    }
  });

  it('renders PoruthamScreen in Tamil with ScoreRing and BottomSheet star picker', async () => {
    await render(
      <Provider store={makeStore()}>
        <PoruthamScreen />
      </Provider>,
    );
    expect(screen.queryByText(/10 பொருத்த விவரம்/)).toBeNull();
    await fireEvent.press(screen.getByText('பெண் (மணமகள்)'));
    await fireEvent.press(screen.getByText('ரோகிணி'));
    await fireEvent.press(screen.getByText('மாப்பிள்ளை (மணமகன்)'));
    await fireEvent.press(screen.getByText('உத்திராடம்'));
    expect(screen.getByText('பொருத்தம் பார்க்க')).toBeDisabled();
    await fireEvent.press(screen.getByText('மகரம்'));
    await fireEvent.press(screen.getByText('பொருத்தம் பார்க்க'));
    expect(screen.getByText(/ரஜ்ஜுப் பொருத்தம்/)).toBeTruthy();
    expect(screen.getByText(/\/10/)).toBeTruthy();

    const share = jest.spyOn(Share, 'share').mockRejectedValueOnce(new Error('Share is unavailable'));
    try {
      await fireEvent.press(screen.getByText(i18n.t('common.share')));
      expect(await screen.findByText('பொருத்த விவரங்களை நகலெடுக்கவும்')).toBeTruthy();
      expect(screen.getByText(/ரோகிணி.*உத்திராடம்/s)).toBeTruthy();
    } finally {
      share.mockRestore();
    }
  });

  it('opens the highest available group when selecting a star in the lookup', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen /></Provider>);
    await fireEvent.press(screen.getByText('பொருந்தும் நட்சத்திரங்கள்'));
    await fireEvent.press(screen.getByText('நட்சத்திரத்தைத் தேர்வு செய்க'));
    await fireEvent.press(screen.getByText('ரோகிணி'));
    expect(screen.getAllByText(/\/10$/).length).toBeGreaterThan(0);
  });

  it('searches a detailed wedding date and clears stale results when birth details change', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen /></Provider>);
    await fireEvent.press(screen.getByText('முகூர்த்தம்'));
    await fireEvent.press(screen.getByText('விரிவானது'));
    await fireEvent.press(screen.getByText('ஒரு நாள்'));
    const search = 'முகூர்த்தம் தேடு';
    expect(screen.getByText(search)).toBeDisabled();
    const timeButton = (role: 'bride' | 'groom') =>
      screen.getByLabelText(i18n.t(role, { ns: 'porutham' }) + ' · பிறந்த நேரம்');
    const pickTime = async (role: 'bride' | 'groom', minute: string, pm = false) => {
      await fireEvent.press(timeButton(role));
      if (pm) await fireEvent.press(screen.getByText('மாலை (PM)'));
      await fireEvent.press(screen.getByLabelText('மணி 12'));
      await fireEvent.press(screen.getByLabelText('நிமிடம் ' + minute));
    };
    await fireEvent.changeText(screen.getByLabelText(i18n.t('bride', { ns: 'porutham' }) + ' · பிறந்த தேதி'), '23051995');
    await pickTime('bride', '20');
    await fireEvent.press(screen.getByText(i18n.t('common.cancel')));
    expect(screen.queryByText('12:20 AM')).toBeNull();
    await pickTime('bride', '20');
    await fireEvent.press(screen.getByText('சரி'));
    expect(screen.getByText('12:20 AM')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText(i18n.t('groom', { ns: 'porutham' }) + ' · பிறந்த தேதி'), '18071991');
    await pickTime('groom', '30', true);
    await fireEvent.press(screen.getByText('சரி'));
    expect(screen.getByText('12:30 PM')).toBeTruthy();
    expect(screen.getByText(search)).toBeEnabled();
    await fireEvent.press(screen.getByText(search));
    expect((await screen.findAllByText('தாராபலம் / சந்திரபலம்')).length).toBeGreaterThan(0);
    await fireEvent.changeText(screen.getByLabelText(i18n.t('bride', { ns: 'porutham' }) + ' · பிறந்த தேதி'), '30021995');
    expect(screen.queryByText('தாராபலம் / சந்திரபலம்')).toBeNull();
    expect(screen.getByText(search)).toBeDisabled();
  });

  it('reloads the date-first wedding overview when an existing route receives a new date and venue', async () => {
    const store = makeStore();
    const visit = (d: number, venueId: string) => (
      <Provider store={store}>
        <PoruthamScreen route={{ key: 'porutham', name: 'Porutham', params: {
          weddingDate: { y: 2027, m: 2, d }, venueId,
        } }} />
      </Provider>
    );
    const { rerender } = await render(visit(1, 'madurai'));
    expect(screen.getByDisplayValue('01/02/2027')).toBeTruthy();
    expect(screen.getByText(/திருமண ஊர்.*மதுரை/)).toBeTruthy();
    await fireEvent.press(screen.getByText('முகூர்த்தம் தேடு'));
    expect(await screen.findByText(/1 பிப்ரவரி 2027/)).toBeTruthy();
    expect(screen.queryByText('இருவருக்கும் ஏற்றது')).toBeNull();

    await fireEvent.press(screen.getByText('விரிவானது'));
    await fireEvent.changeText(screen.getByLabelText('பெண் (மணமகள்) · பிறந்த தேதி'), '17121990');
    await rerender(visit(25, 'chennai'));
    expect(screen.queryByText(/1 பிப்ரவரி 2027/)).toBeNull();
    expect(screen.getByDisplayValue('25/02/2027')).toBeTruthy();
    expect(screen.getByText(/திருமண ஊர்.*சென்னை/)).toBeTruthy();
    await fireEvent.press(screen.getByText('விரிவானது'));
    expect(screen.getByLabelText('பெண் (மணமகள்) · பிறந்த தேதி')).toHaveDisplayValue('');
  });

  it('preserves the date and detailed draft across mode and tab changes', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen /></Provider>);
    await fireEvent.press(screen.getByText('முகூர்த்தம்'));
    await fireEvent.press(screen.getByText('நாள் விவரம்'));
    await fireEvent.changeText(screen.getByLabelText('திருமண தேதி'), '25022027');
    await fireEvent.press(screen.getByText('விரிவானது'));
    expect(screen.queryByLabelText('முடிவு')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('பெண் (மணமகள்) · பிறந்த தேதி'), '17121990');
    await fireEvent.press(screen.getByText('10 பொருத்தம்'));
    await fireEvent.press(screen.getByText('முகூர்த்தம்'));
    expect(screen.getByDisplayValue('17/12/1990')).toBeTruthy();
    expect(screen.getByDisplayValue('25/02/2027')).toBeTruthy();
  });

  it('switches from public overview to a personalised search after matching a groom', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen route={{
      key: 'porutham', name: 'Porutham', params: { weddingDate: { y: 2027, m: 2, d: 25 }, venueId: 'madurai' },
    }} /></Provider>);
    await fireEvent.press(screen.getByText('10 பொருத்தம்'));
    await fireEvent.press(screen.getByText('மாப்பிள்ளை (மணமகன்)'));
    await fireEvent.press(screen.getByText('பரணி'));
    await fireEvent.press(screen.getByText('பொருந்தும் நட்சத்திரங்கள்'));
    await fireEvent.press(screen.getAllByText(/\/10$/)[0]);
    await fireEvent.press(screen.getByText('முகூர்த்தம் தேடு'));
    expect(screen.getByText(/பரணி · மேஷம்/)).toBeTruthy();
    expect(screen.getByText(/திருமண ஊர்.*மதுரை/)).toBeTruthy();
    expect(screen.getByDisplayValue('25/02/2027')).toBeTruthy();
    await fireEvent.press(screen.getByText('முகூர்த்தம் தேடு'));
    expect((await screen.findAllByText('தாராபலம் / சந்திரபலம்')).length).toBeGreaterThan(0);
  });

  it('checks both wall lengths in each room without truncating pasted values', async () => {
    const store = makeStore();
    const roomView = (room: typeof ROOMS[number]) => (
      <Provider store={store}>
        <ManaiyadiScreen route={{ key: 'room', name: 'Manaiyadi', params: { roomId: room.id } }} />
      </Provider>
    );
    const { rerender } = await render(roomView(ROOMS[0]));
    const length = screen.getByLabelText('நீளம் · அடி');
    expect(length.props.maxLength).toBeUndefined();
    await fireEvent.changeText(length, '1000');
    expect(screen.getByText(/3 இலக்கங்கள்/)).toBeTruthy();
    await fireEvent.changeText(length, '10');
    await fireEvent.changeText(screen.getByLabelText('அகலம் · அடி'), '8');
    for (const room of ROOMS) {
      await rerender(roomView(room));
      expect(screen.getByText(room.name.ta)).toBeTruthy();
      expect(screen.getAllByText('இந்த மரபில் ஏற்ற அளவு')).toHaveLength(2);
    }
  });

  it('renders BirthStarScreen in Tamil and opens date-picker BottomSheet', async () => {
    await render(
      <Provider store={makeStore()}>
        <BirthStarScreen />
      </Provider>,
    );
    expect(screen.queryByText(/உங்கள் பிறப்பு விவரம்/)).toBeNull();
    expect(screen.queryByText(/என் சுயவிவரத்தில் சேமி/)).toBeNull();

    await fireEvent.press(screen.getByLabelText('பிறந்த தேதியைத் தேர்வு செய்க'));
    expect(screen.getAllByText('பிறந்த தேதியைத் தேர்வு செய்க')).toHaveLength(2);
    expect(screen.getByText('1990s')).toBeTruthy();
  });

  it('keeps the daily city when selecting a birthplace', async () => {
    const store = makeStore();
    await render(<Provider store={store}><BirthStarScreen /></Provider>);
    await fireEvent.press(screen.getByLabelText('நகரத்தைத் தேர்வு செய்க'));
    await fireEvent.press(screen.getByText('மதுரை'));
    expect(screen.getByText('மதுரை')).toBeTruthy();
    expect(store.getState().profile.placeId).toBe('chennai');
  });

  it('allows selecting an exact birth minute', async () => {
    await render(
      <Provider store={makeStore()}>
        <BirthStarScreen />
      </Provider>,
    );

    await fireEvent.press(screen.getByLabelText('பிறந்த நேரம்'));
    expect(screen.getByText('நிமிடம்')).toBeTruthy();
    await fireEvent.press(screen.getByText('37'));
    await fireEvent.press(screen.getByText('சரி'));

    expect(screen.getByText('09:37 AM')).toBeTruthy();
    expect(screen.queryByText(/உங்கள் பிறப்பு விவரம்/)).toBeNull();
    await fireEvent.press(screen.getByLabelText('பிறந்த தேதியைத் தேர்வு செய்க'));
    await fireEvent.press(screen.getByText('சரி'));
    expect(screen.getByText(/உங்கள் பிறப்பு விவரம்/)).toBeTruthy();
    expect(screen.getByText(/என் சுயவிவரத்தில் சேமி/)).toBeTruthy();
    const naming = screen.getByRole('button', { name: /பெயரின் முதல் எழுத்து/ });
    expect(naming.props.accessibilityState.expanded).toBe(false);
    await fireEvent.press(naming);
    expect(naming.props.accessibilityState.expanded).toBe(true);
    expect(screen.getByLabelText(/தேர்ந்தெடுத்த பாதம்/)).toBeTruthy();
    await fireEvent.press(naming);
    expect(screen.queryByLabelText(/தேர்ந்தெடுத்த பாதம்/)).toBeNull();
    await fireEvent.press(screen.getByText('நட்சத்திர விவரங்கள்'));
    expect(screen.getByText(/வாங்கவோ அணியவோ/)).toBeTruthy();
  });

  it('renders DaylightTimeline and Brahma Muhurtham inside NallaNeramScreen', async () => {
    await render(
      <Provider store={makeStore()}>
        <NallaNeramScreen />
      </Provider>,
    );
    expect(screen.getByText('பகல் நேரக் காட்சி (உதயம் – அஸ்தமனம்)')).toBeTruthy();
    expect(screen.queryByText('பிரம்ம முகூர்த்தம்')).toBeNull();
    await fireEvent.press(screen.getByText('முகூர்த்த நேரம்'));
    expect(screen.getByText('பிரம்ம முகூர்த்தம்')).toBeTruthy();
  });

  it('shows Valarpirai/Theipirai on NallaNaal cards and opens Viratham reminder sheet', async () => {
    await render(
      <Provider store={makeStore()}>
        <NallaNaalScreen />
      </Provider>,
    );
    // Wait for deferred month calculation (30ms timer)
    expect((await screen.findAllByText(/வளர்பிறை|தேய்பிறை/)).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByText('நினைவூட்டல்'));
    expect(screen.getByText('விரத நினைவூட்டல்கள்')).toBeTruthy();
    expect(screen.getAllByText('பௌர்ணமி').length).toBeGreaterThan(0);
    expect(screen.getAllByText('சஷ்டி').length).toBeGreaterThan(0);
    expect(screen.getAllByText('பிரதோஷம்').length).toBeGreaterThan(0);
  });

  it('defers wedding calculations until requested and marks caution-only calendar dates', async () => {
    const store = makeStore();
    store.dispatch(setPlannerView('calendar'));
    const calculate = jest.spyOn(weddingEngine, 'weddingDay');
    const now = jest.spyOn(nowHook, 'useNow')
      .mockReturnValue(new Date('2027-01-01T05:00:00Z'));
    try {
      await render(<Provider store={store}><NallaNaalScreen /></Provider>);
      await screen.findAllByText('18');
      expect(calculate).not.toHaveBeenCalled();
      await fireEvent.press(screen.getByText('முகூர்த்தம்'));
      await screen.findAllByLabelText(/முகூர்த்தம் · சரிபார்க்கவும்/, {}, { timeout: 5000 });
      expect(calculate).toHaveBeenCalled();
      const cautions = calculate.mock.results.filter(r => r.value.best?.status === 'caution');
      expect(cautions.length).toBeGreaterThan(0);
      expect(screen.queryAllByLabelText(/முகூர்த்தம் · சரிபார்க்கவும்/)).toHaveLength(cautions.length);
    } finally {
      calculate.mockRestore();
      now.mockRestore();
    }
  });

  it('renders custom devotional ObservanceIcon for every special day and prioritises correctly', async () => {
    const ids: SpecialId[] = [
      'tamilNewYear', 'pongal', 'mattuPongal', 'thaiPoosam', 'mahaShivaratri',
      'panguniUthiram', 'aadiPerukku', 'navarathri', 'saraswatiPooja', 'vijayadashami',
      'deepavali', 'vaikuntaEkadashi', 'arudraDarisanam', 'soorasamharam', 'ramaNavami',
      'chitraPournami', 'akshayaTritiya', 'vaikasiVisakam', 'aadiPooram', 'krishnaJayanthi',
      'maasiMagam', 'aadiAmavasai', 'thaiAmavasai', 'mahalayaAmavasai', 'hanumanJayanthi',
      'pradosham', 'ekadashi', 'vinayakaChaturthi', 'sankashti',
      'shashti', 'karthigai', 'karthigaiDeepam', 'pournami', 'amavasai', 'karinaal',
    ];
    for (const id of ids) {
      await render(<ObservanceIcon id={id} size={16} />);
    }
    expect(primaryObservance([{ id: 'karinaal' }, { id: 'pradosham' }])).toBe('pradosham');
    expect(primaryObservance([{ id: 'pournami' }, { id: 'thaiPoosam' }])).toBe('thaiPoosam');
    expect(primaryObservance([{ id: 'karinaal' }])).toBeNull();
  });

  it('detects major annual Tamil festivals accurately for 2025 and 2026', () => {
    const chennai = placeById('chennai');
    const checks: [number, number, number, SpecialId][] = [
      [2025, 1, 14, 'pongal'],
      [2025, 2, 11, 'thaiPoosam'],
      [2025, 2, 26, 'mahaShivaratri'],
      [2025, 4, 14, 'tamilNewYear'],
      [2025, 8, 2, 'aadiPerukku'],
      [2025, 9, 22, 'navarathri'],
      [2025, 10, 1, 'saraswatiPooja'],
      [2025, 10, 2, 'vijayadashami'],
      [2025, 10, 20, 'deepavali'],
      [2026, 1, 14, 'pongal'],
      [2026, 2, 1, 'thaiPoosam'],
      [2026, 2, 15, 'mahaShivaratri'],
      [2026, 4, 1, 'panguniUthiram'],
      [2026, 4, 14, 'tamilNewYear'],
      [2026, 8, 3, 'aadiPerukku'],
      [2026, 10, 11, 'navarathri'],
      [2026, 10, 19, 'saraswatiPooja'],
      [2026, 10, 20, 'vijayadashami'],
      [2026, 11, 8, 'deepavali'],
    ];
    const missed = checks.filter(
      ([y, m, d, id]) => !specialDays(daySummary({ y, m, d }, chennai)).some((s) => s.id === id),
    );
    expect(missed).toEqual([]);
  });
});
