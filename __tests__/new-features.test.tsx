import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { Alert, Linking, Share } from 'react-native';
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
import profile, { setBirthNakshatra, setBirthRashi } from '../src/core/store/profileSlice';
import * as nowHook from '../src/core/hooks/useNow';
import * as weddingEngine from '../src/features/porutham/muhurtham';
import settings, { setPlannerView } from '../src/core/store/settingsSlice';
import compass from '../src/features/vastu/store/compassSlice';
import plan, { placeRoom } from '../src/features/vastu/store/planSlice';
import { computeBirthStar } from '../src/features/birth-star/logic';
import * as reminderUtils from '../src/core/utils/reminders';
import { ManaiyadiScreen, VastuDaysScreen } from '../src/features/vastu/screens/TraditionalTools';
import PlanScreen from '../src/features/vastu/screens/PlanScreen';
import { ROOMS, ROOM_BY_ID } from '../src/features/vastu/data/rooms';
import { analyse } from '../src/features/vastu/utils/scoring';
import { buildReportHtml } from '../src/features/vastu/utils/reportHtml';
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
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    try {
      await render(<Provider store={store}><VastuDaysScreen /></Provider>);
      await fireEvent.press(screen.getAllByText('நினைவூட்டுக').at(-1)!);
      await fireEvent.press(screen.getByText(/ஒரு மணி நேரம் முன்பு ·/));
      expect(store.getState().settings.vastuReminders).toEqual([]);
      expect(alert).toHaveBeenCalledWith(
        i18n.t('traditional.permissionTitle', { ns: 'vastu' }),
        i18n.t('traditional.permissionMessage', { ns: 'vastu' }),
        expect.any(Array),
      );
      const actions = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
      expect(actions.map((action) => action.text)).toContain(i18n.t('traditional.openSettings', { ns: 'vastu' }));
      await act(async () => {
        actions.find((action) => action.text === i18n.t('traditional.openSettings', { ns: 'vastu' }))?.onPress?.();
      });
      expect(openSettings).toHaveBeenCalledTimes(1);
    } finally {
      permission.mockRestore();
      alert.mockRestore();
      openSettings.mockRestore();
    }
  });

  it('books both Vastu alerts and removes them without requesting permission again', async () => {
    const store = makeStore();
    const permission = jest.spyOn(reminderUtils, 'allowReminders').mockResolvedValue(true);
    try {
      await render(<Provider store={store}><VastuDaysScreen /></Provider>);
      await fireEvent.press(screen.getAllByText('நினைவூட்டுக').at(-1)!);
      expect(permission).not.toHaveBeenCalled();
      await fireEvent.press(screen.getByText('இரண்டு நேரங்களிலும்'));
      expect(store.getState().settings.vastuReminders).toMatchObject([{ basis: 'sunrise', lead: 'both' }]);
      expect(await screen.findByText('நினைவூட்டல் சேமிக்கப்பட்டது.')).toBeTruthy();
      await fireEvent.press(screen.getByLabelText(/சேமித்த நினைவூட்டல்கள் \(1\)/));
      await fireEvent.press(screen.getByRole('button', { name: /^இரண்டு நேரங்களிலும் ·/ }));
      await fireEvent.press(screen.getByText('நினைவூட்டலை நீக்குக'));
      expect(store.getState().settings.vastuReminders).toEqual([]);
      expect(await screen.findByText('நினைவூட்டல் நீக்கப்பட்டது.')).toBeTruthy();
      expect(permission).toHaveBeenCalledTimes(1);
    } finally {
      permission.mockRestore();
    }
  });

  it('shares a Vastu day with its Tamil date and timings', async () => {
    const store = makeStore();
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as never);
    try {
      await render(<Provider store={store}><VastuDaysScreen /></Provider>);
      const buttons = screen.getAllByLabelText(/^பகிர்க ·/);
      await fireEvent.press(buttons[0]);
      expect(share).toHaveBeenCalledTimes(1);
      const message = share.mock.calls[0][0].message;
      expect(message).toContain('பூமி பூஜை');
      expect(message).toContain('வாஸ்து புருஷன் விழிப்பு நேரம்');
      expect(message).toContain('சென்னை');
    } finally {
      share.mockRestore();
    }
  });

  it('asks before switching plan modes and keeps placements on cancel', async () => {
    const store = makeStore();
    store.dispatch(placeRoom({ roomId: 'kitchen', zone: 'NE' }));
    await render(<Provider store={store}><PlanScreen /></Provider>);
    await fireEvent.press(screen.getByText('9 கட்டம்'));
    expect(store.getState().plan.mode).toBe('16');
    expect(store.getState().plan.placements).toEqual({ kitchen: 'NE' });
    expect(screen.getByText('வரைபட முறையை மாற்றவா?')).toBeTruthy();
    await fireEvent.press(screen.getByText('ரத்து'));
    expect(store.getState().plan.mode).toBe('16');
    expect(store.getState().plan.placements).toEqual({ kitchen: 'NE' });
    await fireEvent.press(screen.getByText('9 கட்டம்'));
    await fireEvent.press(screen.getByText('மாற்றி அழிக்க'));
    expect(store.getState().plan.mode).toBe('9');
    expect(store.getState().plan.placements).toEqual({});
  });

  it('lists verdict and remedy columns in the Vastu PDF report', async () => {
    await i18n.changeLanguage('ta');
    const analysis = analyse({ pooja: 'SW' });
    const html = buildReportHtml(analysis, 'ta', '19/12/2026');
    expect(html).toContain('<th>திசை</th>');
    expect(html).toContain('<th>முடிவு</th>');
    expect(html).toContain('<th>பரிகாரம் / குறிப்பு</th>');
    expect(html).toContain(`<td class="tip">${ROOM_BY_ID.pooja.remedy.ta}</td>`);
  });

  it('makes plan zones and room options accessible and guards an empty zone clear', async () => {
    const store = makeStore();
    await render(<Provider store={store}><PlanScreen /></Provider>);
    expect(screen.getByText(/பெரிதாக்க இரண்டு விரல்களால் பிஞ்ச் செய்யவும்/)).toBeTruthy();
    expect(screen.getByText('சிறந்தது')).toBeTruthy();
    expect(screen.getByText('தவிர்க்கவும்')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/^வடகிழக்கு \(ஈசான்யம்\)/));
    expect(screen.getByText('இந்த மண்டலத்தைக் காலி செய்க')).toBeDisabled();
    const option = screen.getByLabelText(/^சமையலறை/);
    expect(option.props.accessibilityState).toMatchObject({ selected: false });
    await fireEvent.press(option);
    expect(store.getState().plan.placements).toEqual({ kitchen: 'NE' });
    expect(screen.getByLabelText(/^சமையலறை.*இங்கே உள்ளது/).props.accessibilityState).toMatchObject({ selected: true });
  });

  it('renders PoruthamScreen in Tamil with ScoreRing and BottomSheet star picker', async () => {
    await render(
      <Provider store={makeStore()}>
        <PoruthamScreen />
      </Provider>,
    );
    expect(screen.queryByText('விவரம்')).toBeNull();
    await fireEvent.press(screen.getByText('மணமகள்'));
    await fireEvent.press(screen.getByText('ரோகிணி'));
    await fireEvent.press(screen.getByText('மணமகன்'));
    await fireEvent.press(screen.getByText('உத்திராடம்'));
    expect(screen.getByLabelText('பொருத்தம் பார்க்க')).toBeDisabled();
    await fireEvent.press(screen.getByText('மகரம்'));
    await fireEvent.press(screen.getByLabelText('பொருத்தம் பார்க்க'));
    expect(screen.getByText(/ரஜ்ஜுப் பொருத்தம்/)).toBeTruthy();
    expect(within(screen.getByLabelText('ஒப்பீட்டைச் சேமிக்க')).getByText('சேமிக்க')).toBeTruthy();
    expect(screen.getByText('முகூர்த்தம் தேடுக')).toBeTruthy();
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
    await fireEvent.press(screen.getByText('நட்சத்திரம்'));
    await fireEvent.press(screen.getByText('நட்சத்திரத்தைத் தேர்வு செய்க'));
    await fireEvent.press(screen.getByText('ரோகிணி'));
    expect(screen.getAllByText(/\/10$/).length).toBeGreaterThan(0);
  });

  it('uses the saved profile, swaps the couple, and clears couple selections', async () => {
    const store = makeStore();
    store.dispatch(setBirthNakshatra(3));
    store.dispatch(setBirthRashi(1));
    await render(<Provider store={store}><PoruthamScreen /></Provider>);
    expect(screen.getByLabelText('பொருத்தம் பார்க்க')).toBeDisabled();
    expect(screen.getAllByText('என் சுயவிவரத்தைப் பயன்படுத்துக')).toHaveLength(2);

    await fireEvent.press(screen.getByLabelText('மணமகள்: என் சுயவிவரத்தைப் பயன்படுத்துக'));
    expect(screen.getByLabelText('மணமகள்: ரோகிணி · ரிஷபம்')).toBeTruthy();

    await fireEvent.press(screen.getByText('மணமகன்'));
    await fireEvent.press(screen.getByText('உத்திராடம்'));
    await fireEvent.press(screen.getByText('மகரம்'));
    await fireEvent.press(screen.getByLabelText('பொருத்தம் பார்க்க'));
    expect(screen.getByText('விவரம்')).toBeTruthy();

    const swap = screen.getByLabelText('மணமகள் ↔ மணமகன் மாற்றுக');
    expect(within(swap).getByText('மாற்றுக')).toBeTruthy();
    await fireEvent.press(swap);
    expect(screen.getByLabelText('மணமகள்: உத்திராடம் · மகரம்')).toBeTruthy();
    expect(screen.getByLabelText('மணமகன்: ரோகிணி · ரிஷபம்')).toBeTruthy();
    expect(screen.getByText('விவரம்')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('நீக்குக'));
    expect(screen.getByLabelText('மணமகள்: நட்சத்திரத்தைத் தேர்வு செய்க')).toBeTruthy();
    expect(screen.getByLabelText('மணமகன்: நட்சத்திரத்தைத் தேர்வு செய்க')).toBeTruthy();
    expect(screen.getByLabelText('பொருத்தம் பார்க்க')).toBeDisabled();
    expect(screen.queryByText('விவரம்')).toBeNull();
  });

  it('explains lookup empty states and labels the direction of matching stars', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen /></Provider>);
    await fireEvent.press(screen.getByText('நட்சத்திரம்'));
    expect(screen.getByText('பொருந்தும் நட்சத்திரங்களைப் பார்க்க மேலே ஒருவரின் நட்சத்திரம், ராசியைத் தேர்வு செய்யவும்.')).toBeTruthy();

    await fireEvent.press(screen.getByText('நட்சத்திரத்தைத் தேர்வு செய்க'));
    await fireEvent.press(screen.getByText('மிருகசீரிடம்'));
    expect(screen.getByText('பொருந்தும் நட்சத்திரங்களைப் பார்க்க இந்த நட்சத்திரத்தின் ராசியைத் தேர்வு செய்யவும்.')).toBeTruthy();

    await fireEvent.press(screen.getByText('மிதுனம்'));
    expect(screen.getByText('மணமகள் மிருகசீரிடம் · மிதுனம் — பொருந்தும் மணமகன் நட்சத்திரங்கள்')).toBeTruthy();
    expect(screen.getAllByLabelText(/\/10/)[0]).toBeTruthy();
  });

  it('sanitizes dates, shows per-field errors, and explains why searching is disabled', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen /></Provider>);
    await fireEvent.press(screen.getByText('முகூர்த்தம்'));
    expect(screen.getByLabelText('முகூர்த்தம் தேடுக')).toBeDisabled();
    expect(screen.getByText('இருவரின் நட்சத்திரம், ராசியைத் தேர்வு செய்யவும்.')).toBeTruthy();

    await fireEvent.press(screen.getByText('நாள் விவரம்'));
    const date = screen.getByLabelText('திருமண தேதி');
    await fireEvent.changeText(date, '31/02/2027abc99');
    expect(screen.getByLabelText('திருமண தேதி')).toHaveDisplayValue('31/02/2027');
    expect(screen.getByText('சரியான தேதியை (DD/MM/YYYY) உள்ளிடவும்.')).toBeTruthy();
    expect(screen.getByLabelText('முகூர்த்தம் தேடுக')).toBeDisabled();

    await fireEvent.changeText(date, '');
    expect(screen.getByText('திருமணத் தேதியை உள்ளிடவும்.')).toBeTruthy();
    expect(screen.getByLabelText('முகூர்த்தம் தேடுக')).toBeDisabled();

    await fireEvent.changeText(date, '15062030');
    expect(screen.getByLabelText('திருமண தேதி')).toHaveDisplayValue('15/06/2030');
    expect(screen.queryByText('சரியான தேதியை (DD/MM/YYYY) உள்ளிடவும்.')).toBeNull();
    expect(screen.getByLabelText('முகூர்த்தம் தேடுக')).toBeEnabled();
  });

  it('shares a Muhurtham window and falls back to a copy sheet when sharing fails', async () => {
    const share = jest.spyOn(Share, 'share').mockRejectedValueOnce(new Error('Share is unavailable'));
    try {
      await render(<Provider store={makeStore()}><PoruthamScreen route={{
        key: 'porutham', name: 'Porutham', params: { weddingDate: { y: 2027, m: 2, d: 25 }, venueId: 'madurai' },
      }} /></Provider>);
      await fireEvent.press(screen.getByLabelText('முகூர்த்தம் தேடுக'));
      const buttons = await screen.findAllByLabelText(/இந்த முகூர்த்த நேரத்தைப் பகிர்க/);
      await fireEvent.press(buttons[0]);
      expect(await screen.findByText('முகூர்த்த விவரங்களை நகலெடுக்கவும்')).toBeTruthy();
      expect(share.mock.calls[0][0].message).toContain('முகூர்த்தம்');
    } finally {
      share.mockRestore();
    }
  });

  it('searches a detailed wedding date and clears stale results when birth details change', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen /></Provider>);
    await fireEvent.press(screen.getByText('முகூர்த்தம்'));
    await fireEvent.press(screen.getByText('விரிவானது'));
    await fireEvent.press(screen.getByText('ஒரு நாள்'));
    const search = 'தேடுக';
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
    await fireEvent.press(await screen.findByText(/தவிர்க்கும் நேரங்கள்/));
    expect((await screen.findAllByText('தாராபலம் / சந்திரபலம்')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/தாரை \d+ · சந்திர பலம் \d+/).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/இந்த முகூர்த்த நேரத்தைப் பகிர்க/).length).toBeGreaterThan(0);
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
    await fireEvent.press(screen.getByLabelText('முகூர்த்தம் தேடுக'));
    expect(await screen.findByText(/1 பிப்ரவரி 2027/)).toBeTruthy();
    expect(screen.queryByText('இருவருக்கும் ஏற்றது')).toBeNull();

    await fireEvent.press(screen.getByText('விரிவானது'));
    await fireEvent.changeText(screen.getByLabelText('மணமகள் · பிறந்த தேதி'), '17121990');
    await rerender(visit(25, 'chennai'));
    expect(screen.queryByText(/1 பிப்ரவரி 2027/)).toBeNull();
    expect(screen.getByDisplayValue('25/02/2027')).toBeTruthy();
    expect(screen.getByText(/திருமண ஊர்.*சென்னை/)).toBeTruthy();
    await fireEvent.press(screen.getByText('விரிவானது'));
    expect(screen.getByLabelText('மணமகள் · பிறந்த தேதி')).toHaveDisplayValue('');
  });

  it('preserves the date and detailed draft across mode and tab changes', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen /></Provider>);
    await fireEvent.press(screen.getByText('முகூர்த்தம்'));
    await fireEvent.press(screen.getByText('நாள் விவரம்'));
    await fireEvent.changeText(screen.getByLabelText('திருமண தேதி'), '25022027');
    await fireEvent.press(screen.getByText('விரிவானது'));
    expect(screen.queryByLabelText('முடிவு')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('மணமகள் · பிறந்த தேதி'), '17121990');
    await fireEvent.press(screen.getByText('பொருத்தம்'));
    await fireEvent.press(screen.getByText('முகூர்த்தம்'));
    expect(screen.getByDisplayValue('17/12/1990')).toBeTruthy();
    expect(screen.getByDisplayValue('25/02/2027')).toBeTruthy();
  });

  it('switches from public overview to a personalised search after matching a groom', async () => {
    await render(<Provider store={makeStore()}><PoruthamScreen route={{
      key: 'porutham', name: 'Porutham', params: { weddingDate: { y: 2027, m: 2, d: 25 }, venueId: 'madurai' },
    }} /></Provider>);
    await fireEvent.press(screen.getByText('பொருத்தம்'));
    await fireEvent.press(screen.getByText('மணமகன்'));
    await fireEvent.press(screen.getByText('பரணி'));
    await fireEvent.press(screen.getByText('நட்சத்திரம்'));
    await fireEvent.press(screen.getAllByText(/\/10$/)[0]);
    await fireEvent.press(screen.getByLabelText('முகூர்த்தம் தேடுக'));
    expect(screen.getByText(/பரணி · மேஷம்/)).toBeTruthy();
    expect(screen.getByText(/திருமண ஊர்.*மதுரை/)).toBeTruthy();
    expect(screen.getByDisplayValue('25/02/2027')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('முகூர்த்தம் தேடுக'));
    await fireEvent.press(await screen.findByText(/தவிர்க்கும் நேரங்கள்/));
    expect((await screen.findAllByText('தாராபலம் / சந்திரபலம்')).length).toBeGreaterThan(0);
  });

  it('validates Manaiyadi fields individually and clears one side', async () => {
    await render(<Provider store={makeStore()}><ManaiyadiScreen route={{ key: 'room', name: 'Manaiyadi', params: { roomId: ROOMS[0].id } }} /></Provider>);
    const feet = screen.getByLabelText('நீளம் · அடி');
    const inches = screen.getByLabelText('நீளம் · அங்குலம்');
    await fireEvent.changeText(feet, '12abc');
    expect(screen.getByLabelText('நீளம் · அடி').props.value).toBe('12');
    await fireEvent.changeText(feet, '1000');
    expect(screen.getByText('அடி 1–3 இலக்கங்கள் மட்டும் இருக்க வேண்டும்.')).toBeTruthy();
    await fireEvent.changeText(feet, '');
    expect(screen.queryByText(/அடியை உள்ளிடவும்|அடி 1–3 இலக்கங்கள்/)).toBeNull();
    await fireEvent.changeText(inches, '6');
    expect(screen.queryByText(/அடியை உள்ளிடவும்|அடி 1–3 இலக்கங்கள்/)).toBeNull();
    await fireEvent.changeText(inches, '');
    await fireEvent.changeText(feet, '10');
    await fireEvent.changeText(inches, '12');
    expect(screen.getByText('அங்குலம் 0 முதல் 11 வரை இருக்க வேண்டும்.')).toBeTruthy();
    await fireEvent.changeText(inches, '');
    await fireEvent.changeText(feet, '0');
    expect(screen.getByText('மொத்த அளவு பூஜ்ஜியத்தை விட அதிகமாக இருக்க வேண்டும்.')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('நீளம் · அழிக்க'));
    expect(screen.getByLabelText('நீளம் · அடி').props.value).toBe('');
    expect(screen.getByLabelText('நீளம் · அங்குலம்').props.value).toBe('');
    expect(screen.queryByText(/அடியை உள்ளிடவும்|அடி 1–3 இலக்கங்கள்|மொத்த அளவு/)).toBeNull();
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
    expect(screen.getAllByText('தேர்வு செய்க')).toHaveLength(2);
    expect(screen.queryByText('மாற்றுக')).toBeNull();

    await fireEvent.press(screen.getByLabelText('பிறந்த தேதியைத் தேர்வு செய்க'));
    expect(screen.getByText('பிறந்த தேதியைத் தேர்வு செய்க')).toBeTruthy();
    expect(screen.getByText('1990s')).toBeTruthy();
  });

  it('keeps the daily city when selecting a birthplace', async () => {
    const store = makeStore();
    await render(<Provider store={store}><BirthStarScreen /></Provider>);
    await fireEvent.press(screen.getByLabelText('பிறந்த ஊர்'));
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
    expect(screen.getByText('தேர்வு செய்க')).toBeTruthy();
    expect(screen.getByText('மாற்றுக')).toBeTruthy();
    expect(screen.queryByText(/உங்கள் பிறப்பு விவரம்/)).toBeNull();
    await fireEvent.press(screen.getByLabelText('பிறந்த தேதியைத் தேர்வு செய்க'));
    await fireEvent.press(screen.getByText('சரி'));
    expect(screen.getByText(/உங்கள் பிறப்பு விவரம்/)).toBeTruthy();
    expect(screen.queryByText('தேர்வு செய்க')).toBeNull();
    expect(screen.getAllByText('மாற்றுக')).toHaveLength(2);
    expect(screen.getByText(/சேமிக்க…/)).toBeTruthy();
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
