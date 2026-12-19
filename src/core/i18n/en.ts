import type ta from './ta';

type Translation = typeof ta;

const en: Translation = {
  common: {
    cancel: 'Cancel',
    ok: 'OK',
    delete: 'Delete',
    share: 'Share',
    degrees: '{{value}}°',
    previous: 'Previous',
    next: 'Next',
    info: 'Info',
    close: 'Close',
    show: 'Show',
    hide: 'Hide',
  },
  home: {
    nextTime: 'Next good time in {{duration}}',
    activeTime: 'Good time now · until {{time}}',
    hours: '{{h}}h {{m}}m',
    minutes: '{{m}} min',
    setRasi: 'Choose your Rasi',
    title: 'Nalla Neram',
    openSettings: 'Settings',
    back: 'Home',
    viewDay: 'View full day ›',
    toolsTitle: 'More tools',
  },
  place: {
    choose: 'Choose a city',
    detect: 'Detect nearest city',
    detecting: 'Detecting…',
    detectFailed: 'Could not detect location.',
  },
  datetime: {
    nextDay: 'next day',
    today: 'Today',
  },
  profile: {
    title: 'Birth details',
    hint: 'Choose them to include Tarabalam and Chandrabalam.',
    nakshatra: 'Birth nakshatra',
    rashi: 'Birth rashi',
    clear: 'Clear selection',
  },
  settings: {
    morning: 'Morning summary',
    morningHint: 'Get daily good times and selected reminders in one notification, in {{city}} time.',
    includeRahu: 'Include Rahu Kalam',
    alertTime: 'Notification time',
    title: 'Settings',
    language: 'Language',
    tamil: 'தமிழ்',
    english: 'English',
    voice: 'Voice guidance',
    voiceHint: 'Speaks guidance aloud in Tamil (if the device supports it).',
    reminders: 'Viratham & Chandrashtamam reminders',
    remindersHint: 'Offline morning alerts for Pradosham, Ekadashi, Amavasai, Pournami and your Chandrashtamam days (next 60 days).',
    webAlerts: 'Use the Android or iOS app for notifications.',
    alertError: 'Could not update notifications. Check notification permissions.',
    remindersDenied: 'Notification permission is required for reminders.',
    resetData: 'Erase all data',
    resetConfirm: 'All your data and settings will be erased. Continue?',
    about: 'About',
    aboutText: 'A collection of everyday tools rooted in Tamil tradition. Information is guidance only; regions and practitioners differ.',
    privacyPolicy: 'Privacy Policy',
    version: 'Version {{value}}',
  },
};

export default en;
