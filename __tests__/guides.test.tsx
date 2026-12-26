import { configureStore } from '@reduxjs/toolkit';
import { NavigationContext } from '@react-navigation/native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Provider } from 'react-redux';

import { SPECIAL_DAYS } from '../src/core/astro/names';
import { chandrashtamaRashi } from '../src/core/astro/dayExtras';
import InfoNote from '../src/core/components/InfoNote';
import { GUIDES, findTopics, matches, relatedTopics } from '../src/core/data/guides';
import { RULEBOOK_SECTIONS } from '../src/core/data/rulebook';
import i18n from '../src/core/i18n';
import GlossaryScreen from '../src/core/screens/GlossaryScreen';
import settings, { setLanguage, setSeniorMode } from '../src/core/store/settingsSlice';
import { evaluatePorutham, PORUTHAM_NAMES } from '../src/features/porutham/logic';
import { reasonDetails, reasons } from '../src/features/porutham/weddingLabels';

const makeStore = (lang: 'en' | 'ta') => {
  const store = configureStore({ reducer: { settings } });
  store.dispatch(setLanguage(lang));
  store.dispatch(setSeniorMode(true));
  return store;
};

describe('Beginner explanations', () => {
  afterAll(async () => { await i18n.changeLanguage('ta'); });

  it('covers every day, compatibility check and wedding reason with localized content', () => {
    const sections = new Set(RULEBOOK_SECTIONS.map(s => s.id));
    for (const day of Object.keys(SPECIAL_DAYS)) expect(GUIDES).toHaveProperty(day);
    expect(Object.keys(matches).sort()).toEqual(Object.keys(PORUTHAM_NAMES).sort());
    expect(Object.keys(reasonDetails).sort()).toEqual(Object.keys(reasons).sort());
    for (const guide of Object.values(GUIDES)) {
      expect(sections.has(guide.section)).toBe(true);
      for (const field of [guide.title, guide.meaning, guide.use, guide.example]) {
        expect(field.ta).toMatch(/[\u0b80-\u0bff]/);
        expect(field.en).toMatch(/[a-z]/i);
        expect(field.en).not.toMatch(/[\u0b80-\u0bff]/);
      }
    }
  });

  it('keeps the example and key-check wording consistent with the calculations', () => {
    expect(chandrashtamaRashi(7)).toBe(0);
    expect(GUIDES.chandrashtama.example.en).toMatch(/Aries.*Scorpio/);
    expect(GUIDES.chandrashtama.example.ta).toMatch(/மேஷம்.*விருச்சிக/);
    expect(evaluatePorutham(0, 0, 1, 0).items.filter(x => x.critical).map(x => x.id))
      .toEqual(['dina', 'yoni', 'rashi', 'rajju', 'vedhai']);
    expect(relatedTopics.compatibility).toHaveLength(10);
    expect(GUIDES.compatibility.meaning.en).toContain('does not change this score');
  });

  it('finds Tamil, alternate spellings and exact matches before partial hits', () => {
    expect(findTopics('  RAhu-kalam ')[0]).toBe('rahu');
    expect(findTopics('திதி')[0]).toBe('tithi');
    expect(findTopics('Thithi')).toContain('tithi');
    expect(findTopics('பௌர்ணமி'.normalize('NFD'))[0]).toBe('pournami');
    expect(findTopics('not-a-real-term')).toEqual([]);
  });

  it('puts long Tamil text inside the scroll area and keeps Close outside it', async () => {
    await i18n.changeLanguage('ta');
    await render(<Provider store={makeStore('ta')}><InfoNote topic="date" /></Provider>);
    await fireEvent.press(screen.getByLabelText('நல்ல நாள் பற்றிய தகவல்'));
    const body = screen.getByTestId('guide-scroll');
    expect(StyleSheet.flatten(body.props.style).flexShrink).toBe(1);
    expect(within(body).getByText(GUIDES.date.example.ta)).toBeTruthy();
    expect(within(screen.getByLabelText('விளக்கத்தைப் பகிர்க')).getByText('பகிர்க')).toBeTruthy();
    expect(within(body).queryByText('மூடுக')).toBeNull();
    await fireEvent.press(screen.getByText(GUIDES.karinaal.title.ta));
    expect(screen.getByText(GUIDES.karinaal.meaning.ta)).toBeTruthy();
    await fireEvent.press(screen.getByText('பின்னே'));
    await fireEvent.press(screen.getByText('மூடுக'));
    expect(screen.queryByText(GUIDES.date.example.ta)).toBeNull();
  });

  it('opens an English explanation from a Tamil search and retains the query after closing', async () => {
    await i18n.changeLanguage('en');
    await render(<Provider store={makeStore('en')}><GlossaryScreen /></Provider>);
    const input = screen.getByPlaceholderText('Search in Tamil or English');
    await fireEvent.changeText(input, 'லக்னம்');
    await fireEvent.press(screen.getByText('Lagna'));
    expect(screen.getByText(GUIDES.lagna.example.en)).toBeTruthy();
    expect(within(screen.getByLabelText('Share explanation')).getByText('Share')).toBeTruthy();
    await fireEvent.press(screen.getByText('Close'));
    expect(screen.getByDisplayValue('லக்னம்')).toBeTruthy();
  });

  it('finds newly introduced ritual terms in both languages and opens them from a related guide', async () => {
    for (const [enQuery, taQuery, expected] of [
      ['Nishitha', 'நிஷிதா', 'nishitha'],
      ['Tharpanam', 'தர்ப்பணம்', 'tharpanam'],
      ['Kutup', 'குதுப்', 'kutup'],
      ['Aparahna', 'அபராஹ்னம்', 'aparahna'],
      ['Vidyarambham', 'வித்யாரம்பம்', 'vidyarambham'],
      ['Madhyahna', 'மத்யாஹ்னம்', 'madhyahna'],
      ['Shukla Tritiya', 'வளர்பிறை திருதியை', 'shuklaTritiya'],
      ['Theerthavari', 'தீர்த்தவாரி', 'theerthavari'],
      ['Golu', 'கொலு', 'golu'],
    ] as const) {
      expect(findTopics(enQuery)[0]).toBe(expected);
      expect(findTopics(taQuery)[0]).toBe(expected);
    }
    await i18n.changeLanguage('en');
    await render(<Provider store={makeStore('en')}><InfoNote topic="mahalayaAmavasai" /></Provider>);
    await fireEvent.press(screen.getByLabelText(`Information about ${GUIDES.mahalayaAmavasai.title.en}`));
    await fireEvent.press(screen.getByRole('button', { name: 'Kutup' }));
    expect(screen.getByText(GUIDES.kutup.meaning.en)).toBeTruthy();
  });

  it('passes the festival and observance date to the Festival times screen', async () => {
    await i18n.changeLanguage('en');
    const date = { y: 2029, m: 2, d: 12 };
    const navigate = jest.fn();
    await render(
      <Provider store={makeStore('en')}>
        <NavigationContext.Provider value={{ navigate } as unknown as React.ContextType<typeof NavigationContext>}>
          <InfoNote topic="thaiAmavasai" date={date} />
        </NavigationContext.Provider>
      </Provider>,
    );
    await fireEvent.press(screen.getByLabelText(`Information about ${GUIDES.thaiAmavasai.title.en}`));
    await fireEvent.press(screen.getByRole('button', { name: 'Festival times' }));
    expect(navigate).toHaveBeenCalledWith('NallaNeram', { date, festival: 'thaiAmavasai', requestId: expect.any(Number) });
    expect(screen.queryByText(GUIDES.thaiAmavasai.meaning.en)).toBeNull();
  });
});
