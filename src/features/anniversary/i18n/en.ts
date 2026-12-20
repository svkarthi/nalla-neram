import type ta from './ta';

type Translation = typeof ta;

const en: Translation = {
  title: 'Tamil Date & Star Finder',
  subtitle: 'Find Tamil star birthdays, annual Thithi dates, or convert any date.',
  tabs: {
    star: 'Star Day',
    thithi: 'Thithi Day',
    convert: 'Converter',
  },
  year: 'Year',
  tamilMonth: 'Tamil month',
  nakshatra: 'Nakshatra',
  paksha: 'Paksha',
  thithi: 'Thithi',
  gregorianDate: 'English date',
  resultsTitle: 'Matching dates in {{year}}',
  noMatches: 'No matching date in this year. Try the next year.',
  window: 'Until {{range}}',
  tamilDateLabel: '{{year}} · {{month}} {{day}}',
  tithiLabel: 'Thithi',
  nakshatraLabel: 'Nakshatra',
  daysAway: 'in {{days}} days',
  tomorrow: 'Tomorrow',
  note: 'Computed using Thirukanitha ephemeris for the selected city. Some family traditions follow sunrise-only tithi/nakshatra, which can differ by one day.',
};

export default en;
