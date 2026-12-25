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
  exampleInputs: 'Example selections · {{examples}}',
  multipleMatches: '{{total}} separate occurrences in {{year}}.',
  resultsTitle: 'Matching dates in {{year}}',
  noMatches: 'No matching date in this year. Try the next year.',
  window: 'Until {{range}}',
  tamilDateLabel: '{{year}} · {{month}} {{day}}',
  tithiLabel: 'Thithi',
  nakshatraLabel: 'Nakshatra',
  daysAway: 'in {{days}} days',
  tomorrow: 'Tomorrow',
  note: 'Thirukanitha calculations use the selected city. Each interval is listed on the local date it covers longest. Traditions based on sunrise may differ by one day.',
  infoTitle: 'Star Day vs Thithi Day',
  infoText: 'Star Day (Nakshatra) is typically used for Tamil birthdays and temple prayers. Thithi Day is typically used for annual memorial observances and ancestral rituals.',
};

export default en;
