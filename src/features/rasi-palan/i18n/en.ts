import type ta from './ta';

const en: typeof ta = {
  title: 'Rasi Palan',
  subtitle: 'Moon-transit daily horoscope',
  subtitleToday: "Today's Moon-transit daily horoscope",
  subtitleDate: 'Moon-transit horoscope for {{date}}',
  goToday: 'Back to today',
  moonTransit: 'Moon on {{date}}: {{rashi}} · {{star}}',
  moonTransitToday: "Today's Moon: {{rashi}} · {{star}}",
  chandrashtamaLine: 'Chandrashtamam ({{date}}): {{rashi}}',
  chandrashtamaLineToday: 'Chandrashtamam today: {{rashi}}',
  readingFor: 'Reading for: {{name}}',
  yourRashi: 'Your Rashi',
  setMine: 'Save Rashi for…',
  luckyColor: 'Colour',
  luckyNumber: 'Number',
  luckyDirection: 'Direction',
  tone: {
    excellent: 'Excellent',
    good: 'Good Day',
    fair: 'Balanced',
    caution: 'Be Mindful',
  },
  disclaimer: 'Note: Calculated offline from Moon transit (Chandra Gochara) and Chandrabalam for {{date}}.',
  disclaimerToday: 'Note: Calculated offline from today’s Moon transit (Chandra Gochara) and Chandrabalam.',
  infoTitle: 'What do Chandrashtamam & Rasi Palan mean?',
  infoText: 'Chandrashtamam occurs when the Moon passes through the 8th sign from your Rashi — it is a day to stay calm and avoid major decisions. Other daily ratings come from the Moon’s position relative to each sign (Chandrabalam).',
};

export default en;
