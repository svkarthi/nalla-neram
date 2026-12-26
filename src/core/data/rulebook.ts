import type { IconName } from '../components/ui';
import type { Bilingual } from '../i18n';

export type RulebookSection = {
  id: string;
  icon: IconName;
  title: Bilingual;
  summary: Bilingual;
  rules: Bilingual[];
  source: Bilingual;
};

const b = (ta: string, en: string): Bilingual => ({ ta, en });

export const RULEBOOK_SECTIONS: RulebookSection[] = [
  {
    id: 'panchangam',
    icon: 'weather-sunny',
    title: b('திருக்கணித பஞ்சாங்கம் & வானியல்', 'Thirukanitha Panchangam & Astronomy'),
    summary: b(
      'அனைத்து வானியல் கணக்கீடுகளும் இணையமின்றி உங்கள் சாதனத்திலேயே துல்லியமாகக் கணக்கிடப்படுகின்றன.',
      'All astronomical calculations run 100% offline on your device using modern planetary ephemerides.',
    ),
    rules: [
      b(
        'முறை: திருக்கணித (திருக் சித்தாந்த) முறை — லஹிரி (சித்திராபட்ச) அயனாம்சம் (J2000-இல் 23°51′25″ + துல்லிய அயன மாற்றம்).',
        'System: Thirukanitha (Drik Siddhanta) with Lahiri (Chitrapaksha) Ayanamsha (23°51′25″ at J2000 plus precession).',
      ),
      b(
        'சூரிய உதயம் & அஸ்தமனம்: தேர்ந்தெடுத்த ஊரின் அட்சரேகை, தீர்க்கரேகை மற்றும் நேர மண்டலத்திற்கு ஏற்ப உண்மையான உதய–அஸ்தமனம்.',
        'Sunrise & Sunset: Computed for the selected city’s exact latitude, longitude, and timezone.',
      ),
      b(
        'பஞ்ச அங்கங்கள்: திதி (சந்திரன்–சூரியன் 12° கோண வேறுபாடு), நட்சத்திரம் (நிரயன சந்திரன் 13°20′), யோகம் (சூரியன்+சந்திரன் 13°20′), கரணம் (6° அரைத் திதி), கிழமை. லக்னம் தனியாகக் கணக்கிடப்படும்.',
        'Five limbs: Tithi (12° Moon–Sun elongation), Nakshatra (13°20′ sidereal Moon), Yoga (13°20′ Sun+Moon), Karana (6° half-tithi), and weekday. Lagna (Ascendant) is calculated separately.',
      ),
      b(
        'தமிழ் மாதம் & தேதி: சூரியன் ஒவ்வொரு நிரயன ராசியிலும் (சங்கராந்தி) நுழையும் துல்லிய நேரத்தைக் கொண்டு தமிழ் மாதமும் தேதியும் நிர்ணயிக்கப்படுகின்றன.',
        'Tamil Solar Date: Determined from exact sidereal Sun ingress (Sankranti) into each Rashi.',
      ),
      b(
        'வாக்கிய பஞ்சாங்க வேறுபாடு: பாரம்பரிய அச்சு வாக்கிய பஞ்சாங்கங்களுடன் சில நிமிடங்கள் அல்லது திதி மாறும் நேரத்தில் சிறிய வேறுபாடு இருக்கலாம்.',
        'Note on Vakya calendars: Printed Vakya almanacs may differ by a few minutes or occasional tithi boundaries compared to Thirukanitha.',
      ),
    ],
    source: b(
      'வானியல் எபிமெரிஸ் (VSOP87 / ELP2000 — Astronomy Engine), லஹிரி அயனாம்சம் & திருக்கணித பஞ்சாங்க விதிகள்.',
      'VSOP87 / ELP2000 planetary ephemeris (Astronomy Engine), Lahiri Ayanamsha, and Thirukanitha Siddhanta.',
    ),
  },
  {
    id: 'dayparts',
    icon: 'clock-check-outline',
    title: b('நல்ல நேரம், கௌரி, ராகு காலம் & ஹோரை', 'Nalla Neram, Gowri, Rahu & Horas'),
    summary: b(
      'அன்றாட சுப நேரங்களும் தவிர்க்க வேண்டிய காலங்களும் உங்கள் ஊரின் பகல் நேரத்தின்படி கணக்கிடப்படுகின்றன.',
      'Daily auspicious and caution windows calculated for your chosen city.',
    ),
    rules: [
      b(
        'இரு கணக்கீட்டு அடிப்படைகள்: (1) சூரிய உதயம்–அஸ்தமனம் (திருக்கணித முறை — பகலை 8 சம பாகங்களாகப் பிரிப்பது) அல்லது (2) நிலையான காலை 6:00 – மாலை 6:00 (அச்சு நாட்காட்டி முறை).',
        'Two selectable bases: (1) Sunrise-to-sunset (divides local daylight into 8 equal parts) or (2) Fixed 6:00 AM–6:00 PM (printed wall-calendar style).',
      ),
      b(
        'ராகு காலம், எமகண்டம், குளிகை: பகலின் எட்டு சம பாகங்களில் கிழமைக்குரிய ஒரு பாகம். நிலையான முறையில் மட்டும் எப்போதும் 90 நிமிடம்.',
        'Rahu Kalam, Yamagandam & Kuligai: Standard weekday eighth-parts of daylight.',
      ),
      b(
        'பிரம்ம முகூர்த்தம் & அபிஜித்: சூரிய உதயத்திற்கு 96 முதல் 48 நிமிடம் முன்பு பிரம்ம முகூர்த்தம்; பகலின் 8-வது முகூர்த்தம் அபிஜித் (புதன்கிழமை தவிர்த்து).',
        'Brahma Muhurtham (96–48 min before local sunrise) and Abhijit (8th daylight muhurta, omitted on Wednesdays).',
      ),
      b(
        'சுப முகூர்த்த நேரம்: காலை நல்ல நேரம் + கௌரி நல்ல நேரத்தில் ராகு, எமகண்டம், குளிகை மற்றும் தியாஜ்யம் ஆகியவை முழுமையாக நீக்கப்பட்டுக் காட்டப்படும்.',
        'Morning Subha Muhurtha: Morning Nalla Neram + Gowri strictly excluding Rahu, Yama, Kuligai, and Thiyajyam.',
      ),
      b(
        'ஹோரைகள் & சூலம்: கிழமை அதிபதியிலிருந்து தொடங்கும் 12 பகல் + 12 இரவு கிரக ஹோரைகள்; கிழமைக்குரிய சூலம் & பரிகாரத் திசை.',
        'Planetary Horas (12 day + 12 night hours starting with the weekday ruler) and weekday Soolam with Pariharam.',
      ),
    ],
    source: b(
      'பாரம்பரிய தமிழ் பஞ்சாங்க காலப் பகுப்பு, கௌரி பஞ்சாங்கம் & தியாஜ்ய நட்சத்திர அட்டவணை.',
      'Traditional Tamil Panchangam day-part tables, Gowri Panchangam, and classical Nakshatra Thiyajyam rules.',
    ),
  },
  {
    id: 'festivals',
    icon: 'oil-lamp',
    title: b('திருவிழா உகந்த நேரங்கள் & விரத நாட்கள்', 'Festival Ritual Timings & Viratham Days'),
    summary: b(
      'திதி அடிப்படையிலான திருவிழாக்களுக்கு துல்லியமான திதி–காலச் சேர்க்கையும், இல்ல வழிபாடுகளுக்கு பொதுவான நல்ல நேரமும் தெளிவாகப் பிரித்துக் காட்டப்படுகின்றன.',
      'Tithi-specific festivals use exact tithi-window intersections, while household festivals are clearly labeled as General Nalla Neram.',
    ),
    rules: [
      b(
        'அட்சய திருதியை: பூஜை (காலை ∩ திருதியை) & தங்கம் வாங்க (திருதியை − ராகு/எமகண்டம்) — அனைத்தும் வளர்பிறை திருதியை திதிக்குள் மட்டுமே.',
        'Akshaya Tritiya: Pooja (morning ∩ Tritiya) and Gold Purchase (Tritiya minus Rahu/Yama), strictly inside active Shukla Tritiya.',
      ),
      b(
        'கிருஷ்ண ஜெயந்திக்கு தேய்பிறை அஷ்டமியும் இரவின் நடுப்பகுதியும் சேரும் நேரம் நிஷிதா பூஜைக்குக் காட்டப்படும். இல்ல வழிபாட்டுக்கான பொதுவான நல்ல நேரம் தனியாகக் காட்டப்படும்.',
        'For Krishna Jayanthi, Nishitha Pooja uses the overlap of waning Ashtami with the middle of the night. Optional household slots are listed separately.',
      ),
      b(
        'விநாயகர் சதுர்த்தி: வருடாந்திர ஆவணி சதுர்த்திக்கு மட்டுமே மத்யாஹ்ன (பகல் 2/5–3/5) ∩ சதுர்த்தி பூஜை நேரம்; மாதாந்திர வளர்பிறை சதுர்த்தி தனி விரதமாகவே இருக்கும்.',
        'Vinayagar Chaturthi: Annual Bhadrapada/Aavani observance only uses Madhyahna (2/5–3/5 daylight) ∩ Shukla Chaturthi; monthly Chaturthi stays separate.',
      ),
      b(
        'ஆடி, தை, மகாளய அமாவாசைகளில் அமாவாசை திதிக்குள் ராகு காலமும் எமகண்டமும் நீக்கிய காலை தர்ப்பண நேரம் கிடைக்கலாம். மகாளயத்தில் குதுப், அபராஹ்ன நேரங்களும் திதியுடன் பொருந்தினால் காட்டப்படும். சடங்கு நேரம் இல்லாவிட்டால் கிடைக்கும் பகல் திதி நேரம் மட்டும் காட்டப்படும்.',
        'Aadi, Thai and Mahalaya Amavasai can show morning Tharpanam within the active lunar day, outside Rahu Kalam and Yamagandam. Mahalaya can also show Kutup and Aparahna when they overlap Amavasai. If no ritual slot is available, the card may show only the daytime lunar window.',
      ),
      b(
        'சங்கடஹர சதுர்த்திக்கு சூரிய மறைவுக்கு 2 முதல் 4 மணி நேரம் கழித்துள்ள வழிபாட்டு நேரம் காட்டப்படும். சந்திர உதய நேரத்தைத் தனியாகச் சரிபாருங்கள்.',
        'The Sankashti worship suggestion is two to four hours after sunset. Check the local moonrise separately before breaking a fast.',
      ),
      b(
        'தீபாவளி, சிவராத்திரி & கார்த்திகை தீபம்: தீபாவளி கங்கா ஸ்நானம் அதிகாலையில் & லட்சுமி பூஜை அமாவாசை–பிரதோஷம் சேரும் மாலையில் (சில ஆண்டுகளில் மறுநாள் மாலை); சிவராத்திரி 4 கால பூஜை மறுநாள் தேதியுடன்; கார்த்திகை வீட்டு தீபம் உள்ளூர் அஸ்தமனத்தின்படி (கோவில் மகாதீபம் கோவில் அறிவிப்பின்படி).',
        'Deepavali (pre-dawn Ganga Snanam + Amavasai–Pradosha Lakshmi Pooja, rolling to next evening when applicable), Maha Shivaratri (4 night Kaalas + Nishitha with next-day date), and Karthigai (local sunset home lamp lighting; temple Maha Deepam follows temple schedule).',
      ),
      b(
        'பொதுவான நல்ல நேரம்: பொங்கல், மாட்டுப் பொங்கல், புத்தாண்டு, ஆடிப்பெருக்கு, கொலு, ஆயுத பூஜை, விஜயதசமி ஆகியவை ராகு·எமகண்டம் நீக்கிய பொதுவான நல்ல நேரமாகத் தெளிவாகக் குறிக்கப்படுகின்றன.',
        'General Nalla Neram: Pongal, Mattu Pongal, Tamil New Year, Aadi Perukku, Navarathri/Golu, Saraswati Pooja & Vijayadashami are explicitly labeled as General Nalla Neram excluding Rahu & Yama.',
      ),
    ],
    source: b(
      'தர்மசிந்து, நிர்ணயசிந்து & திருக்கணித விரத–திருவிழா நிர்ணய விதிகள் (2026–2035 சென்னை, லண்டன், சிட்னி சோதனை செய்யப்பட்டது).',
      'Dharmasindhu, Nirnayasindhu & Thirukanitha festival/viratham rules (verified 2026–2035 across Chennai, London, and Sydney).',
    ),
  },
  {
    id: 'nallaNaal',
    icon: 'calendar-check',
    title: b('நல்ல நாள், முகூர்த்தம் & விடுமுறை', 'Nalla Naal, Muhurtham & Holidays'),
    summary: b(
      'நிகழ்ச்சிக்கு ஏற்ப நாளை மதிப்பிடுகிறோம். பிறப்பு விவரங்களைச் சேர்த்தால் தனிப்பட்ட காரணங்களையும் பார்க்கலாம்.',
      'The selected purpose determines the day rating. Birth details add personal checks when supplied.',
    ),
    rules: [
      b(
        'தாராபலம் (9-வகை சுழற்சி): ஜன்ம நட்சத்திரத்திலிருந்து அன்றைய நட்சத்திரம் எத்தனையாவது என்பதன் மூலம் சம்பத், க்ஷேம, சாதக, மித்ர, பரம மித்ர தாரைகள் சுபமாகக் கொள்ளப்படும்.',
        'Tarabalam (9-fold cycle): Counts from birth Nakshatra to the day’s Nakshatra; Sampat, Kshema, Sadhaka, Mitra & Parama Mitra are favourable.',
      ),
      b(
        'சந்திரபலம் & சந்திராஷ்டமம்: ஜன்ம ராசியிலிருந்து 1, 3, 6, 7, 10, 11-ஆம் இடங்களில் சந்திரன் இருப்பது சுபம்; 8-ஆம் இட சஞ்சாரம் சந்திராஷ்டமம் எனக் குறிக்கப்படும்.',
        'Chandrabalam & Chandrashtama: Moon in houses 1, 3, 6, 7, 10, 11 from birth Rashi is favourable; 8th house transit is flagged as Chandrashtama.',
      ),
      b(
        'பொது மதிப்பீடு பகலில் நான்கில் ஒரு பங்கு கடந்த நேரத்தை அடிப்படையாகக் கொண்டது. கரிநாள் எனில் அதிகபட்சம் 30 மதிப்பெண். திருமணத்திற்கு அன்றைய சிறந்த முகூர்த்த நேரமே அடிப்படை.',
        'The general rating samples the morning one quarter of the way from sunrise to sunset. Karinaal caps the rating at 30. Marriage dates use the best available wedding window.',
      ),
      b(
        'அரசு & வங்கி விடுமுறைகள்: தமிழ்நாடு பொது விடுமுறைகள் & வங்கி விடுமுறைகள் நிலையான அட்டவணையின்படி காட்டப்படுகின்றன (அரசு அறிவிப்புக்கு ஏற்ப மாறலாம்).',
        'Govt & Bank Holidays: Standard Tamil Nadu public and bank holiday schedules (subject to official annual gazette updates).',
      ),
    ],
    source: b(
      'முகூர்த்த சிந்தாமணி, பாரம்பரிய தாராபலம்–சந்திரபலம் விதிகள் & தமிழ்நாடு பொது விடுமுறை அட்டவணை.',
      'Muhurtha Chintamani, classical Tarabalam/Chandrabalam rules, and Tamil Nadu public holiday schedules.',
    ),
  },
  {
    id: 'rasiBirth',
    icon: 'star-four-points-outline',
    title: b('இராசி பலன், ஜன்ம நட்சத்திரம் & திதி/நட்சத்திர நாள்', 'Rasi Palan, Birth Star & Anniversary Finder'),
    summary: b(
      'குடும்ப உறுப்பினர்களின் பிறப்பு விவரங்களுக்கான தினசரி கோச்சார பலனும், துல்லிய பிறந்த நட்சத்திர/திதி கணக்கீடும்.',
      'Daily Moon-transit guidance for saved family profiles plus exact birth-star and annual Nakshatra/Tithi finder.',
    ),
    rules: [
      b(
        'தினசரி இராசி பலன் சூரிய உதயத்தில் சந்திரன் உங்கள் பிறந்த இராசியிலிருந்து எத்தனையாவது இராசியில் இருக்கிறார் என்பதைப் பொறுத்தது. பகலில் இராசி மாறும் நேரத்தைப் பஞ்சாங்கத்தில் பார்க்கலாம்.',
        'Daily Rasi Palan uses the Moon’s sign at local sunrise, counting your birth sign as one. Check Panchangam for changes later in the day.',
      ),
      b(
        'ஜன்ம நட்சத்திரம் & பாதம்: பிறந்த தேதி, நேரம் மற்றும் ஊருக்கு ஏற்ப துல்லிய நிரயன சந்திர பாகையைக் கணக்கிட்டு நட்சத்திரம், பாதம் (1–4) மற்றும் ராசி வழங்கப்படும்.',
        'Birth Star & Pada: Computes exact sidereal Moon longitude at birth date, time, and city to determine Nakshatra, Pada (1–4), and Rashi.',
      ),
      b(
        'நட்சத்திர / திதி ஆண்டு நாள்: தேர்ந்தெடுத்த தமிழ் மாதத்தில் உங்கள் பிறந்த நட்சத்திரம் அல்லது நினைவு திதி எந்த ஆங்கிலத் தேதியில் வருகிறது என்பதைக் கண்டறியும்.',
        'Star / Tithi Anniversary Finder: Locates the exact Gregorian date in the target Tamil solar month when a given Nakshatra or Tithi occurs.',
      ),
    ],
    source: b(
      'பாரம்பரிய சந்திர கோச்சார பலன் விதிகள் & திருக்கணித நிரயன சந்திர கணக்கீடு.',
      'Classical lunar Gochara (transit) principles and Thirukanitha sidereal Moon ephemeris.',
    ),
  },
  {
    id: 'porutham',
    icon: 'heart-multiple-outline',
    title: b('திருமணப் பொருத்தம் & முகூர்த்தம்', 'Thirumana Porutham & Wedding Muhurtham'),
    summary: b(
      'தமிழ் மரபு தசப் பொருத்தம் (10 பொருத்தம்) மற்றும் இருவருக்குமான திருமண முகூர்த்தத் தேர்வு.',
      'Traditional Tamil 10 Porutham (Dasa Porutham) matching and couple-specific wedding Muhurtham finder.',
    ),
    rules: [
      b(
        '10 பொருத்தங்கள்: தினம், கணம், மகேந்திரம், ஸ்திரீ தீர்க்கம், யோனி, ராசி, ராசி அதிபதி, வசியம், ரஜ்ஜு (கழுத்து/தலை/உதர/தொடை/பாத ரஜ்ஜு பிரிவுடன்) & வேதை.',
        '10 Poruthams: Dina, Gana, Mahendra, Stree Deergha, Yoni, Rashi, Rashi Adhipathi, Vasya, Rajju (with body-part classification), and Vedha.',
      ),
      b(
        '★ தினம், யோனி, இராசி, ரஜ்ஜு, வேதை ஆகிய ஐந்தைக் குறிக்கும். ரஜ்ஜு அல்லது வேதை பொருந்தாவிட்டால் மொத்த மதிப்பெண் எதுவாக இருந்தாலும் மறுபரிசீலனை தேவை. லக்னம் திருமண நேரத் தேடலுக்குரியது.',
        '★ marks Dina, Yoni, Rashi, Rajju and Vedhai. Only a Rajju or Vedhai mismatch overrides the score. Birth Lagna is used in detailed wedding timing, separately from these ten checks.',
      ),
      b(
        'திருமண முகூர்த்தத் தேடல்: மணமகள்–மணமகன் இருவருக்கும் தாராபலம், சந்திரபலம், சுப திதி, சுப நட்சத்திரம் மற்றும் திருமண ஊரின் சுப லக்னம் சரிபார்க்கப்படும்.',
        'Wedding Muhurtham Finder: Evaluates combined Tarabalam, Chandrabalam, auspicious Tithi/Nakshatra, and venue Lagna for both bride and groom.',
      ),
    ],
    source: b(
      'தென்னிந்திய தசப் பொருத்த சாஸ்திரம், பிருஹத் பராசர ஹோரா சாஸ்திரம் & தமிழ் ஜோதிட நூல்கள்.',
      'South Indian Dasa Porutham tradition, Brihat Parashara Hora Shastra, and classical Tamil Jyotisha texts.',
    ),
  },
  {
    id: 'vastu',
    icon: 'compass-outline',
    title: b('வாஸ்து, உச்ச வாசல் & மனையடி சாஸ்திரம்', 'Vastu, Ucha Vasal & Manaiyadi Sasthiram'),
    summary: b(
      '8 திசை வாஸ்து மண்டலம், 32-பாத உச்ச வாசல், மனை வடிவம்/வீதி சூலம் மற்றும் 6–100 அடி மனையடி அளவுகள்.',
      '8-direction Vastu Mandala, 32-Pada main entrance scoring, Plot/Veedhi Shoola, and 6–100 ft Manaiyadi tables.',
    ),
    rules: [
      b(
        'திசை & 8 மண்டல மதிப்பீடு: உண்மையான வடக்கு (True North) திசைகாட்டியுடன் அறைகளின் திசைப் பொருத்தம், பிரம்மஸ்தானம் (மையம்) மற்றும் 100-மதிப்பெண் அறிக்கை.',
        'Directional & 8-Zone Scoring: True-north compass guidance, room-by-direction alignment, Brahmasthana (center) check, and 100-point report.',
      ),
      b(
        '32-பாத உச்ச வாசல் & வீதி சூலம்: நான்கு திசைகளிலும் தலா 8 சம பாகங்களில் உச்ச/நீச வாசல் இடங்கள்; மனை வடிவம் மற்றும் சாலை சந்திப்பு (வீதி சூலம்) விதிகள்.',
        '32-Pada Ucha Vasal & Veedhi Shoola: Entrance placement across the eight equal sections on each side, plus plot shape and road-thrust rules.',
      ),
      b(
        'மனையடி சாஸ்திரம்: 6–100 அடி நீள/அகல அளவுகள், 6–30 அடி சுவர் உயரங்கள், 11 சுப யோக இணைகள் (எ.கா. 39×59) மற்றும் அறைப் பரிந்துரைகள்.',
        'Manaiyadi Sasthiram: 6–100 ft floor measurements, 6–30 ft wall heights, 11 recognized Yoga pairs, and room dimension guidance.',
      ),
      b(
        'வாஸ்து நாட்கள்: பாரம்பரிய தமிழ் சூரிய மாதங்களின் 8 வாஸ்து புருஷன் விழிக்கும் நாட்களும் பூமி பூஜை நேரங்களும்.',
        'Vastu Days: The 8 traditional Tamil solar-month Vastu Purusha waking dates and Bhoomi Pooja windows.',
      ),
    ],
    source: b(
      'மயமதம், மானசாரம், வாஸ்து சாஸ்திரம் & பாரம்பரிய தமிழ் மனையடி சாஸ்திர அட்டவணைகள்.',
      'Mayamata, Manasara, classical Vastu Shastra, and traditional Tamil Manaiyadi Sasthiram tables.',
    ),
  },
  {
    id: 'padhigam',
    icon: 'book-open-page-variant-outline',
    title: b('பதிகங்கள் & வெளிப்படையான குறிப்பு', 'Sacred Padhigams & Transparency Note'),
    summary: b(
      'தினசரி கிழமை, திதி மற்றும் நட்சத்திரத்திற்கு ஏற்ற தமிழ் பக்திப் பதிகங்கள்.',
      'Classical Tamil devotional hymns matched to the day’s weekday, Tithi, and Nakshatra.',
    ),
    rules: [
      b(
        'பதிகத் தேர்வு: சிவாலய திருமுறைகள் (தேவாரம், திருவாசகம்), நாலாயிர திவ்வியப் பிரபந்தம், திருப்புகழ் மற்றும் அபிராமி அந்தாதி ஆகியவற்றிலிருந்து நாள் பொருத்தத்திற்கு ஏற்ப பரிந்துரைக்கப்படும்.',
        'Hymn selection: Recommended from Thirumurai (Thevaram, Thiruvasagam), Nalayira Divya Prabandham, Thiruppugazh, and Abirami Anthathi based on weekday, Tithi, and Nakshatra.',
      ),
      b(
        'தனியுரிமை & ஆஃப்லைன்: உங்கள் குடும்ப நட்சத்திரம், ஊர் மற்றும் வாஸ்து வரைபடங்கள் அனைத்தும் உங்கள் சாதனத்திலேயே சேமிக்கப்படுகின்றன.',
        'Privacy & Offline: All calculations run locally on your device; your family profiles, city, and floor plans stay private.',
      ),
      b(
        'வழிகாட்டுதல் குறிப்பு: இச்செயலி பாரம்பரிய அறிவையும் துல்லிய வானியல் கணக்கீட்டையும் எளிமைப்படுத்தி வழங்குகிறது. திருமணம், கிரகப்பிரவேசம் போன்ற முக்கிய சடங்குகளுக்கு உங்கள் குடும்பப் புரோகிதர் அல்லது ஆலய பஞ்சாங்கத்தையும் அணுகவும்.',
        'Guidance note: This app simplifies traditional Tamil reference systems with accurate astronomy. For major ceremonies or temple-specific festivals, please also consult your family priest or temple schedule.',
      ),
    ],
    source: b(
      'திருமுறைகள் (சைவ மரபு), நாலாயிர திவ்வியப் பிரபந்தம் (வைணவ மரபு) & தமிழ் பக்தி இலக்கியங்கள்.',
      'Thirumurai (Shaiva canon), Nalayira Divya Prabandham (Vaishnava canon), and classical Tamil devotional literature.',
    ),
  },
];
