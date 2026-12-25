import type { SpecialId } from '../astro/specialDays';
import type { Bilingual } from '../i18n';
import { SPECIAL_DAYS } from '../astro/names';
import { PORUTHAM_NAMES, type PoruthamId } from '../../features/porutham/logic';

type Section = 'panchangam' | 'dayparts' | 'festivals' | 'nallaNaal' | 'rasiBirth' | 'porutham' | 'vastu' | 'padhigam';
export type Guide = {
  section: Section;
  title: Bilingual;
  meaning: Bilingual;
  use: Bilingual;
  example: Bilingual;
  aliases: string;
};

const b = (ta: string, en: string): Bilingual => ({ ta, en });
const entry = (section: Section, title: Bilingual, meaning: Bilingual, use: Bilingual, example: Bilingual, aliases = ''): Guide =>
  ({ section, title, meaning, use, example, aliases });

const timing = {
  start: entry('dayparts', b('நாளா, நேரமா?', 'Which day or what time?'),
    b('நல்ல நாள் என்பது தேதியைத் தேர்வு செய்ய உதவும். நல்ல நேரம் என்பது அந்தத் தேதியில் எப்போது தொடங்கலாம் என்பதைக் காட்டும்.', 'Nalla Naal helps you pick a date. Nalla Neram shows times to start something on that date.'),
    b('முதலில் நிகழ்ச்சி நடக்கும் ஊரைத் தேர்ந்தெடுங்கள். தேதி முடிவாகிவிட்டால் நேரத்தை மட்டும் பார்க்கலாம்.', 'Choose the city where the event will happen. If the date is fixed, go straight to the timings.'),
    b('கல்லூரி விழாவுக்கு நாள் தேட நல்ல நாள் பாருங்கள். அன்று விழாவைத் தொடங்க நல்ல நேரம் பாருங்கள்.', 'Pick a date for a college festival in Nalla Naal, then look up a time for the opening ceremony in Nalla Neram.'), 'beginner basics ஆரம்பம்'),
  good: entry('dayparts', b('நல்ல நேரம்', 'Nalla Neram'),
    b('புதிய செயலைத் தொடங்க மரபுப்படி ஏற்றதாகக் கருதப்படும் நேரம்.', 'A period traditionally chosen to begin something new.'),
    b('காலை அல்லது மாலை நேரத்தைத் தேர்வு செய்யலாம். அந்த நேரத்திற்குள் வேலையை முடிக்க வேண்டியதில்லை.', 'Choose a morning or evening slot. Only the start needs to fall inside it.'),
    b('காலை 9 முதல் 10 வரை எனில், 9:30 மணிக்குப் புதிய பாடத்தைப் படிக்கத் தொடங்கலாம்.', 'If the slot runs from 9 to 10 am, you could start a new course at 9:30 and keep studying after 10.'), 'good time auspicious'),
  avoid: entry('dayparts', b('தவிர்க்க வேண்டிய நேரங்கள்', 'Times to avoid'),
    b('ராகு காலமும் எமகண்டமும் புதிய சுப காரியங்களைத் தொடங்கப் பலர் தவிர்க்கும் நேரங்கள். குளிகையில் தொடங்குவது மீண்டும் நடக்கும் என்பது ஒரு நம்பிக்கை.', 'Rahu Kalam and Yamagandam are periods when some families avoid new ceremonial beginnings. Kuligai is traditionally associated with repetition.'),
    b('இது தொடக்க நேரத்தைத் தேர்ந்தெடுக்க மட்டுமே. வகுப்பு, தேர்வு, நேர்முகத் தேர்வு போன்றவற்றைத் தள்ளிப்போட வேண்டியதில்லை.', 'Use this when you have a choice of start time. Keep fixed commitments such as classes, exams and interviews.'),
    b('ராகு காலத்தில் தேர்வு இருந்தால் குறித்த நேரத்தில் செல்லுங்கள். வீட்டுப் பூஜையை விரும்பினால் வேறு நேரத்தில் தொடங்கலாம்.', 'Attend your exam on schedule even during Rahu Kalam. You might choose another time for a house blessing.')),
  rahu: entry('dayparts', b('ராகு காலம்', 'Rahu Kalam'),
    b('கிழமைக்கு ஏற்ப மாறும் பகல் நேரத்தின் ஒரு பகுதி. புதிய சுப நிகழ்ச்சியை இந்த நேரத்தில் தொடங்குவதைச் சிலர் தவிர்ப்பார்கள்.', 'One part of the daytime, chosen by weekday, traditionally set aside from new ceremonial starts.'),
    b('சூரிய உதயத்தைப் பயன்படுத்தும் போது ஊருக்கு ஊர் நேரம் மாறலாம்.', 'When timings follow sunrise, the hours can differ by city.'),
    b('ஏற்கெனவே நடக்கும் வகுப்பை நிறுத்த வேண்டியதில்லை.', 'If a lecture has already begun, carry on as usual.'), 'raahu raghu rahukalam ராகுகாலம்'),
  yama: entry('dayparts', b('எமகண்டம்', 'Yamagandam'),
    b('ராகு காலம் போலவே புதிய தொடக்கங்களுக்குச் சிலர் தவிர்க்கும் இன்னொரு நேரம்.', 'A second daily period, separate from Rahu Kalam, that some families avoid for new beginnings.'),
    b('நேரத்தை நீங்களே தேர்வு செய்ய முடிந்தால் தொடங்கும் நேரத்தை மட்டும் ஒப்பிடுங்கள்.', 'Compare the proposed start with this interval if your plans are flexible.'),
    b('அலுவலகத்தில் வழக்கமான கூட்டத்தை மாற்றத் தேவையில்லை.', 'A routine work meeting can go ahead.'), 'yama yamagandam emagandam எமகண்டம்'),
  kuligai: entry('dayparts', b('குளிகை', 'Kuligai'),
    b('இந்த நேரத்தில் செய்யும் செயல் மீண்டும் நடக்கும் என்பது மரபு நம்பிக்கை.', 'In some traditions, an activity begun during Kuligai is associated with repetition.'),
    b('ஒருமுறை மட்டும் நடக்கும் சடங்குக்கு வேறு நேரம் தேர்ந்தெடுப்பது வழக்கம்.', 'Some families prefer a different slot for a one-time ceremony.'),
    b('வழக்கமான இசைப் பயிற்சியைத் தொடரலாம்.', 'You can keep your regular music practice.'), 'gulika kulikai'),
  gowri: entry('dayparts', b('கௌரி நல்ல நேரம்', 'Gowri Nalla Neram'),
    b('கௌரி பஞ்சாங்கத்தில் காட்டப்படும் கூடுதல் நல்ல நேரங்கள் இவை.', 'Gowri is another traditional timetable for choosing a start time.'),
    b('குடும்பத்தில் கௌரி நேரம் பார்க்கும் வழக்கம் இருந்தால் இதையும் பாருங்கள். இரண்டு பட்டியலும் ஒன்றாக இருக்க வேண்டியதில்லை.', 'Check this list if your family follows Gowri. Its times can differ from regular Nalla Neram.'),
    b('காலை நல்ல நேரம் பொருந்தாவிட்டால் கௌரி நேரத்தில் வேறு வாய்ப்பு உள்ளதா எனப் பாருங்கள்.', 'If you miss the morning slot, check whether Gowri offers a later option.'), 'gauri gowri'),
  hora: entry('dayparts', b('ஹோரை', 'Hora'),
    b('பகலையும் இரவையும் தனித்தனியாக 12 பாகங்களாகப் பிரித்து ஒவ்வொன்றுக்கும் ஒரு கிரகத்தின் பெயர் தரப்படுகிறது.', 'Daylight and night are each divided into 12 periods, each named after a planet in the traditional system.'),
    b('ஒவ்வொரு ஹோரையும் சரியாக 60 நிமிடம் இருக்காது. அட்டவணையில் தொடக்கமும் முடிவும் பாருங்கள்.', 'A Hora can be longer or shorter than 60 minutes. Check its actual start and end.'),
    b('படிப்புக்கு நேரம் தேர்ந்தெடுக்க விரும்பினால் புதன் ஹோரையைப் பார்க்கலாம்.', 'For a study session, you could look for Mercury Hora, traditionally linked with learning.'), 'horai planetary hour'),
  muhurtham: entry('dayparts', b('முகூர்த்த நேரம்', 'Muhurtha Neram'),
    b('ஒரு சுப நிகழ்ச்சியைத் தொடங்கத் தேர்ந்தெடுக்கும் நேரம்.', 'A time chosen for the start of a ceremony.'),
    b('இங்கு காலை நல்ல நேரம், கௌரி நேரம் இரண்டிலிருந்தும் ராகு காலம், எமகண்டம், குளிகை, தியாஜ்யம் நீக்கப்படுகின்றன.', 'This morning list removes Rahu Kalam, Yamagandam, Kuligai and Thiyajyam from regular and Gowri good times.'),
    b('திருமணத்திற்கு இருவரின் பிறப்பு விவரங்களையும் சேர்த்துப் பார்க்கத் திருமண முகூர்த்தத் தேடலைப் பயன்படுத்துங்கள்.', 'For a wedding, use the wedding planner to check a time against both people’s birth details.'), 'muhurtam muhurtham muhoortham muhurta'),
  varjyam: entry('dayparts', b('தியாஜ்யம் / வர்ஜ்யம்', 'Thiyajyam / Varjyam'),
    b('நட்சத்திரத்தை வைத்து கணக்கிடும் ஒரு குறுகிய நேரம். புதிய தொடக்கங்களுக்கு இதைச் சிலர் தவிர்ப்பார்கள்.', 'A short period based on the current star, traditionally excluded from ceremonial starts.'),
    b('முகூர்த்தப் பட்டியலில் இந்த நேரம் ஏற்கெனவே நீக்கப்பட்டுள்ளது.', 'The morning Muhurtha list already excludes it.'),
    b('ஒரே நல்ல நேரம் இரு சிறு பகுதிகளாகத் தெரிவதற்கு இது ஒரு காரணமாக இருக்கலாம்.', 'This can explain a gap between two otherwise suitable slots.')),
  brahma: entry('dayparts', b('பிரம்ம முகூர்த்தம்', 'Brahma Muhurtham'),
    b('சூரியன் உதிக்கும் முன் உள்ள அமைதியான காலைப் பொழுது.', 'A traditional period before sunrise.'),
    b('தியானம், வழிபாடு அல்லது பதிகம் படிக்கப் பயன்படுத்துவார்கள்.', 'Some people use this quiet time for prayer, meditation or reading hymns.'),
    b('காலையில் தியானிக்க விரும்பினால் உங்கள் ஊருக்கான நேரத்தைப் பாருங்கள்.', 'If you prefer to meditate early, check the time for your city.')),
  abhijit: entry('dayparts', b('அபிஜித் முகூர்த்தம்', 'Abhijit Muhurta'),
    b('உள்ளூர் சூரிய நண்பகலை ஒட்டிய ஒரு சிறிய சுப நேரம்.', 'A short traditional window around local solar noon.'),
    b('இது சரியாக 12 மணிக்கு இருக்க வேண்டியதில்லை. இந்த முறையில் புதன்கிழமை காட்டப்படாது.', 'It need not start at 12 o’clock. This method omits it on Wednesdays.'),
    b('நண்பகலில் பூஜை செய்ய நினைத்தால் அன்றைய நேரத்தைப் பாருங்கள்.', 'For a midday prayer, check the displayed interval.'), 'abhijith'),
  sulam: entry('dayparts', b('சூலம்', 'Sulam'),
    b('கிழமைப்படி பயணத்தைத் தொடங்கச் சிலர் தவிர்க்கும் திசை.', 'A direction some families traditionally avoid when starting a journey on a given weekday.'),
    b('பரிகாரம் என்பது மரபு வழக்கம். பயணப் பாதுகாப்பை இது கணிப்பதில்லை.', 'The remedy shown is a custom. This label does not predict travel safety.'),
    b('கல்லூரிக்குச் செல்லும் வழக்கமான பேருந்தைத் தவறவிட வேண்டியதில்லை.', 'You can take your usual bus to college.'), 'soolam travel'),
};

const calendar = {
  panchangam: entry('panchangam', b('பஞ்சாங்கம்', 'Panchangam'),
    b('ஒரு நாளின் ஐந்து விவரங்களைக் காட்டும் நாட்குறிப்பு. அவை கிழமை, திதி, நட்சத்திரம், யோகம், கரணம்.', 'A traditional calendar with five parts. It gives the weekday, lunar day (Tithi), Moon’s star (Nakshatra), Yogam and Karanam.'),
    b('கிழமை தவிர மற்றவை நாளின் நடுவிலும் மாறலாம். ஒரு பகுதி மட்டும் சுப காரியங்களுக்கு ஏற்றதல்ல என்றால் அந்த நேரத்தை மட்டும் கவனியுங்கள்.', 'Read each end time. The other four parts can change during a day, so a warning may apply to just one interval.'),
    b('ரோகிணி காலை 10 மணி வரை என்றால் 10 மணிக்குப் பிறகு அடுத்த நட்சத்திரத்தைப் பாருங்கள்.', 'If Rohini lasts until 10 am, look at the next star for an 11 am event.'), 'panchang panchangam almanac'),
  tithi: entry('panchangam', b('திதி', 'Tithi'),
    b('சூரியனுக்கும் சந்திரனுக்கும் இடையிலான கோணத்தை வைத்து கணக்கிடப்படும் சந்திர நாள்.', 'A lunar day measured by the changing angle between the Sun and Moon.'),
    b('விரதம் அல்லது முன்னோர் நினைவு நாள் பார்க்க உதவும். நள்ளிரவில் தொடங்க வேண்டியதில்லை.', 'Families use it for observances and memorials. A Tithi can begin or end partway through a date.'),
    b('ஏகாதசி என்பது வளர்பிறை அல்லது தேய்பிறையின் 11ஆம் திதி.', 'Ekadashi is the eleventh Tithi of either half of the lunar month.'), 'thithi thithy lunar day'),
  star: entry('panchangam', b('நட்சத்திரம்', 'Nakshatra'),
    b('சந்திரன் செல்லும் பாதையை 27 பகுதிகளாகப் பிரிக்கிறார்கள். சந்திரன் இருக்கும் பகுதியே அப்போதைய நட்சத்திரம்.', 'The Moon’s path is divided into 27 sections called stars. The one the Moon occupies now is the current Nakshatra.'),
    b('நீங்கள் பிறந்த நேரத்தில் இருந்த நட்சத்திரமே உங்கள் ஜன்ம நட்சத்திரம்.', 'Your birth star is the section the Moon occupied when you were born.'),
    b('இன்று ரோகிணி என்றாலும் உங்கள் பிறந்த நட்சத்திரம் மாறாது.', 'Today’s star might be Rohini even if your birth star is different.'), 'nakshathiram natchathiram nakshatram birth star'),
  yoga: entry('panchangam', b('யோகம்', 'Yogam'),
    b('சூரியன், சந்திரன் இரண்டின் நிலைகளையும் சேர்த்து கணக்கிடப்படும் 27 பிரிவுகளில் ஒன்று.', 'One of 27 periods calculated from the combined positions of the Sun and Moon.'),
    b('சுப நாள் தேர்வில் பார்க்கும் பல குறிப்புகளில் இதுவும் ஒன்று.', 'This is one factor in choosing a date for a ceremony.'),
    b('காலை யோகத்திற்குக் கவனம் என்றால் அடுத்த யோகம் எப்போது தொடங்குகிறது எனப் பாருங்கள்.', 'If the morning Yogam has a caution, check when the next one begins.'), 'yoga nithya'),
  karana: entry('panchangam', b('கரணம்', 'Karanam'),
    b('ஒரு திதியின் பாதி நேரத்திற்குக் கரணம் என்று பெயர்.', 'A Karanam is half of one lunar day, or Tithi.'),
    b('விஷ்டி எனப்படும் பத்திரை கரணத்தைச் சுப தொடக்கங்களுக்கு இந்தச் செயலி தவிர்க்கிறது.', 'The app flags a Karanam called Vishti, also called Bhadra, for ceremonial starts.'),
    b('திதி மாறாவிட்டாலும் கரணம் மாறலாம். முடியும் நேரத்தைப் பாருங்கள்.', 'A Karanam can change while the Tithi stays the same. Check its end time.'), 'karana vishti bhadra விஷ்டி பத்திரை'),
  dayYoga: entry('panchangam', b('நாள் யோகம்', 'Day Yogam'),
    b('கிழமையையும் சூரிய உதய நேர நட்சத்திரத்தையும் சேர்த்துக் கிடைக்கும் நாள் வகை.', 'A day classification based on the weekday and star at sunrise.'),
    b('சூரியன், சந்திரன் நிலைகளைச் சேர்த்துக் கணக்கிடும் யோகத்திலிருந்து இது வேறுபடும்.', 'Read it separately from Yogam, which uses the positions of the Sun and Moon.'),
    b('மதியம் நட்சத்திரம் மாறினாலும் நாள் யோகம் அதே பெயரில் இருக்கலாம்.', 'An afternoon star change need not change this label.'), 'siddha amirtha சித்த அமிர்த'),
  nokku: entry('panchangam', b('நோக்கு நாள்', 'Nokku Naal'),
    b('சூரிய உதய நேர நட்சத்திரத்தின் அடிப்படையில் நாளை மேல்நோக்கு, கீழ்நோக்கு அல்லது சமநோக்கு எனப் பிரிப்பது வழக்கம்.', 'A traditional grouping of the sunrise star as upward, downward or level.'),
    b('செய்யும் வேலையின் தன்மைக்கு ஏற்ப சிலர் இதைப் பார்ப்பார்கள்.', 'Some families compare this with the kind of work they plan to start.'),
    b('மேல்நோக்கு என்பது ஒரு வகை. எல்லாச் செயல்களுக்கும் நல்ல நாள் என்று பொருள் இல்லை.', 'Upward is a category. It does not mean every activity is favoured.')),
  lagna: entry('panchangam', b('லக்னம்', 'Lagna'),
    b('ஒரு நேரத்தில் கிழக்கில் உதயமாகும் இராசியே லக்னம். இது சுமார் இரண்டு மணி நேரத்திற்கு ஒருமுறை மாறும்.', 'Lagna is the sign rising in the east at a particular time and place. It changes roughly every two hours.'),
    b('திருமணம் போன்ற நிகழ்ச்சிகளுக்கு நேரம் தேர்ந்தெடுக்க இதைப் பார்ப்பார்கள். பிறந்த நேர லக்னம் தனியானது.', 'Families check it when choosing a ceremony time. Your birth Lagna refers specifically to your own time and place of birth.'),
    b('மேஷ லக்னம் காலை 8:30 வரை எனில் 8:15க்கு மேஷம். 8:30க்குப் பிறகு அடுத்த வரியைப் பாருங்கள்.', 'If Aries lasts until 8:30 am, 8:15 falls in Aries. For 8:45, check the next row.'), 'lagnam laknam ascendant rising sign'),
  chandrashtama: entry('rasiBirth', b('சந்திராஷ்டமம்', 'Chandrashtamam'),
    b('உங்கள் பிறந்த இராசியை ஒன்றாக எண்ணும்போது, சந்திரன் எட்டாவது இராசியில் இருக்கும் காலம்.', 'Count your birth sign as one. Chandrashtamam is the period when the Moon is in the eighth sign from it.'),
    b('சிலர் புதிய சுப நிகழ்ச்சிக்கு வேறு நேரத்தைத் தேர்வு செய்வார்கள். அன்றாட வேலைகளைத் தொடரலாம்.', 'Some families choose a different time for new ceremonies. Everyday tasks can continue.'),
    b('உங்கள் இராசி மேஷம் எனில் சந்திரன் விருச்சிகத்தில் இருக்கும் போது உங்களுக்குச் சந்திராஷ்டமம்.', 'For an Aries birth sign, this occurs while the Moon is in Scorpio.'), 'chandrashtama chandrashtam சந்திராஷ்டமம்'),
  rasi: entry('rasiBirth', b('பிறந்த இராசி', 'Birth Rashi'),
    b('நீங்கள் பிறந்தபோது சந்திரன் இருந்த இராசி இது. இராசி பலன் பார்க்க இதைப் பயன்படுத்துகிறோம்.', 'Your birth Rashi is the sign the Moon occupied at birth. The app uses it for your daily reading.'),
    b('தெரியாவிட்டால் ஜன்ம நட்சத்திரப் பகுதியில் பிறந்த தேதி, நேரம், ஊரை உள்ளிடுங்கள்.', 'Use Birth Star Finder with your birth date, time and city to find it. A birthday alone may be insufficient.'),
    b('பிறந்த இராசி ரிஷபம் என்றால் இன்று சந்திரன் வேறு இராசியில் இருந்தாலும் ரிஷபம் வரியைப் பாருங்கள்.', 'If your birth sign is Taurus, read Taurus even when the Moon is in a different sign today.'), 'rasi palan raasi rashi horoscope zodiac இராசி பலன் ராசி ராசிபலன் இராசிபலன் rasipalan'),
  birth: entry('rasiBirth', b('ஜன்ம நட்சத்திரமும் பாதமும்', 'Birth star and Pada'),
    b('பிறந்த நேர நட்சத்திரத்தின் நான்கு சம பகுதிகளில் ஒன்று உங்கள் பாதம்.', 'Each birth star has four equal quarters. Your Pada tells you which quarter the Moon was in at birth.'),
    b('பெயர் சூட்ட விரும்பினால் உங்கள் பாதத்துக்கு உரிய தொடக்க ஒலியைப் பார்க்கலாம். மற்ற மூன்று ஒலிகளையும் ஒப்பிட வரியைத் தொடுங்கள்.', 'Some families use the sound for that quarter to choose a name. Tap the naming row to compare all four sounds.'),
    b('தொடக்க ஒலி “சு” எனில் சுதா போன்ற பெயரைத் தேர்ந்தெடுக்கலாம். இது குடும்பத்தின் விருப்பம்.', 'For the sound “Su”, a family might choose Sudha. The choice is yours.'), 'janma pada naming baby பெயர்'),
  anniversary: entry('rasiBirth', b('நட்சத்திர நாளா, திதி நாளா?', 'Star day or Tithi day?'),
    b('நட்சத்திர நாள் சந்திரனின் இடத்தைப் பின்பற்றும். திதி நாள் சூரியனுக்கும் சந்திரனுக்கும் இடையிலான கோணத்தைப் பின்பற்றும்.', 'A star day follows the Moon’s position. A Tithi day follows the angle between the Sun and Moon.'),
    b('தமிழ்ப் பிறந்தநாளுக்கு நட்சத்திரமும் முன்னோர் நினைவு நாளுக்குத் திதியும் பார்ப்பது வழக்கம்.', 'Families commonly use the star for a Tamil birthday and the Tithi for an annual memorial.'),
    b('பிறந்தநாள் அர்ச்சனைக்கு நட்சத்திர நாளைத் தேர்வு செய்யலாம். ஆங்கிலத் தேதி ஆண்டுதோறும் மாறலாம்.', 'Choose star day for a birthday temple visit. The calendar date may change each year.'), 'birthday memorial thithi'),
  score: entry('nallaNaal', b('நாள் மதிப்பெண்', 'Day score'),
    b('தேர்வு செய்த நிகழ்ச்சிக்கு ஏற்ப திதி, நட்சத்திரம், கிழமை போன்றவற்றுக்கு மதிப்பெண் கூடும் அல்லது குறையும்.', 'The rating starts at 50. The lunar day, star, weekday and other factors add or subtract points for your chosen purpose.'),
    b('பொதுவான கணக்கில் 60 முதல் நல்ல நாள். 40 முதல் 59 வரை கவனம் தேவை. திருமணத்திற்கு ஏற்ற நேரம் இருக்கிறதா என்று தனியாகப் பார்க்கிறோம்.', 'For ordinary purposes, 60 or more is good and 40–59 is fair. Marriage uses the best available wedding window instead.'),
    b('கரிநாள் என்றால் மற்ற காரணங்கள் சாதகமாக இருந்தாலும் பொதுக் கணக்கில் 30க்கு மேல் மதிப்பெண் வராது.', 'On Karinaal the ordinary score is capped at 30, even if several other factors are favourable.'), 'rating points'),
  units: entry('panchangam', b('நாழிகை, விநாடி', 'Nazhigai and Vinadi'),
    b('இவை பழைய நேர அலகுகள். ஒரு நாழிகை 24 நிமிடங்கள். ஒரு நாழிகையில் 60 விநாடிகள் உண்டு.', 'These are traditional time units. One Nazhigai is 24 minutes and contains 60 Vinadi.'),
    b('இருப்பு என்பது சூரிய உதயத்திலிருந்து அந்த லக்னம் முடிய மீதமுள்ள நேரம்.', 'Balance tells you how much time remains in the rising sign at sunrise.'),
    b('இருப்பு 2 நாழிகை என்றால் சூரிய உதயத்திலிருந்து மேலும் 48 நிமிடங்கள்.', 'A balance of two Nazhigai means 48 minutes remain after sunrise.'), 'naazhigai vinadi balance இருப்பு வினாடி'),
  seasons: entry('panchangam', b('அயனம், பருவம், சக ஆண்டு', 'Ayana, season and Saka year'),
    b('அயனம் என்பது ஆறு மாதப் பகுதி. ருது என்பது இரண்டு தமிழ் மாதங்கள் கொண்ட பருவம். சக ஆண்டு என்பது இன்னொரு ஆண்டு கணக்கு.', 'An Ayana spans six months. A Ritu is a season covering two Tamil months. Saka is another way of numbering years.'),
    b('இந்த விவரங்கள் ஆண்டின் எந்தப் பகுதியில் இருக்கிறோம் என்பதைக் காட்டும். இவை நேரக் குறிப்புகள் அல்ல.', 'These labels place a date within the year. You do not need them to choose a time.'),
    b('ஆடி முதல் மார்கழி வரை தட்சிணாயனம். தை முதல் ஆனி வரை உத்தராயணம்.', 'Aadi through Margazhi is Dakshinayana. Thai through Aani is Uttarayana.'), 'ritu saka dakshinayana uttarayana தட்சிணாயனம் உத்தராயணம் ருது'),
  method: entry('panchangam', b('திருக்கணிதப் பஞ்சாங்கம்', 'Thirukanitha Panchangam'),
    b('சூரியன், சந்திரன் போன்றவற்றின் நிலைகளை வானியல் கணக்குகள் மூலம் அறிந்து நாள் விவரங்களைத் தரும் முறை.', 'This calendar calculates positions of the Sun and Moon to determine timings and changes during a day.'),
    b('ஊரைச் சரியாகத் தேர்வு செய்யுங்கள். அச்சு நாட்காட்டியில் உள்ள நேரத்துடன் ஒப்பிடும்போது கணக்கீட்டு முறையையும் பாருங்கள்.', 'Set your city first. When comparing a printed calendar, check whether it uses local sunrise or fixed daytime hours.'),
    b('காலை 6 மணிக்குப் பதில் 6:20க்கு சூரியன் உதித்தால் ராகு காலம் போன்ற நேரங்கள் மாறலாம்.', 'If sunrise is at 6:20 am, Rahu Kalam can differ from a calendar that starts every day at 6 am.'), 'thirukanidha drik sunrise திருக்கணிதம்'),
  date: entry('nallaNaal', b('நல்ல நாள்', 'Nalla Naal'),
    b('நீங்கள் தேர்ந்தெடுத்த நிகழ்ச்சிக்கு ஒரு தேதி எவ்வளவு பொருந்துகிறது என்பதைக் காட்டும் வழிகாட்டி.', 'This rating is for the activity you selected. A date can suit one purpose more than another.'),
    b('பச்சை என்றால் ஏற்றது. மஞ்சள் என்றால் காரணங்களைப் பாருங்கள். சிவப்பு என்றால் அந்த நிகழ்ச்சிக்கு வேறு நாள் பார்க்கலாம்.', 'Green means suitable. Amber means check the cautions. Red suggests another date for that activity.'),
    b('வீடு புகுவதற்கு நாள் பார்க்கும்போது முதலில் அந்த நிகழ்ச்சியைத் தேர்வு செய்து, பிறகு தேதியைத் தொட்டுக் காரணங்களைப் பாருங்கள்.', 'For a housewarming, select that purpose first. Open a date to see what helped or lowered its rating.'), 'good day date'),
  moon: entry('nallaNaal', b('வளர்பிறை, தேய்பிறை', 'Waxing and waning Moon'),
    b('அமாவாசைக்குப் பின் நிலவின் ஒளிப்பகுதி அதிகரிப்பது வளர்பிறை. பௌர்ணமிக்குப் பின் குறைவது தேய்பிறை.', 'The lit part of the Moon grows after the new moon (Valarpirai) and shrinks after the full moon (Theipirai).'),
    b('புதிய தொடக்கங்களுக்கு சில குடும்பங்கள் வளர்பிறையை விரும்புவார்கள்.', 'Some families prefer the waxing phase for new beginnings.'),
    b('ஒரே பெயருள்ள திதி மாதத்தில் இருமுறை வரலாம். பிறையையும் சரிபாருங்கள்.', 'A Tithi name can repeat in one month. Check which half of the month you need.'), 'valarpirai theipirai தேய்பிறை'),
  karinaal: entry('nallaNaal', b('கரிநாள்', 'Karinaal'),
    b('தமிழ் மாதத்தின் குறிப்பிட்ட நாட்களில் பெரிய சுப நிகழ்ச்சிகளைத் தவிர்ப்பது ஒரு மரபு.', 'Certain dates of a Tamil month are traditionally set aside from major ceremonies.'),
    b('இது ஒரு நாள் முழுவதற்கான குறிப்பு. நல்ல நேரம் வேறொரு கணக்கு.', 'This applies to the date. The good-time list is calculated separately.'),
    b('காலையில் நல்ல நேரம் இருந்தாலும் திருமணத் தேடலில் அந்த நாள் விலக்கப்படலாம்.', 'You may see a good morning slot even when the wedding planner excludes that date.'), 'kari naal'),
  tara: entry('nallaNaal', b('தாராபலம்', 'Tarabalam'),
    b('பிறந்த நட்சத்திரத்திலிருந்து நிகழ்ச்சி நேர நட்சத்திரம் வரை எண்ணிப் பார்க்கும் பொருத்தம்.', 'A traditional comparison between your birth star and the star at the proposed time.'),
    b('ஒன்பது நட்சத்திரங்களுக்கு ஒரு முறை இந்த எண்ணிக்கை மீண்டும் தொடங்கும். அதனால் ஒரே நேரம் இருவருக்கு வேறுபடலாம்.', 'The count repeats in groups of nine. Two people may get different results for one time.'),
    b('திருமண நேரத்தில் தாரை 3, 5 அல்லது 7 எனில் இந்தச் செயலி அந்த நேரத்தை விலக்கும்.', 'For weddings, a count of 3, 5 or 7 excludes that window.'), 'tharabalam tara bala தாரை'),
  chandra: entry('nallaNaal', b('சந்திரபலம்', 'Chandrabalam'),
    b('பிறந்த இராசியிலிருந்து அப்போது சந்திரன் இருக்கும் இராசி வரை எண்ணிப் பார்ப்பது.', 'This compares the Moon’s current sign with your birth sign, counting your sign as one.'),
    b('இராசி பலனிலும் தனிப்பட்ட நாள் தேர்விலும் இது பயன்படுகிறது.', 'It helps explain the daily reading and how adding your birth sign changes date suggestions.'),
    b('எண்ணிக்கை எட்டு எனில் சந்திராஷ்டமம் என்று காட்டப்படும்.', 'A count of eight is flagged as Chandrashtamam.'), 'chandra bala'),
  holidays: entry('nallaNaal', b('அரசு, வங்கி விடுமுறைகள்', 'Government and bank holidays'),
    b('அரசு அலுவலகங்களுக்கும் வங்கிகளுக்கும் தனித்தனி விடுமுறைகள் இருக்கலாம்.', 'Government offices and banks may follow different holiday lists.'),
    b('இங்குள்ள குறியீடுகள் விடுமுறையின் வகையைக் காட்டுகின்றன. சுப நாள் மதிப்பீடு இங்கு இல்லை.', 'Read the symbols as holiday types. There is no auspiciousness rating in this view.'),
    b('வங்கிக்குச் செல்லும் முன் உங்கள் கிளையின் விடுமுறையைச் சரிபாருங்கள்.', 'Check your local branch before planning a bank visit.')),
};

const match = (id: PoruthamId, meaning: Bilingual, example: Bilingual) =>
  entry('porutham', PORUTHAM_NAMES[id], meaning,
    id === 'rajju' || id === 'vedhai'
      ? b('இது பொருந்தாவிட்டால் மொத்த மதிப்பெண் அதிகமாக இருந்தாலும் மறுபரிசீலனை செய்யுமாறு காட்டப்படும்.', 'A mismatch here flags the result for review even with a high total.')
      : b('இது பத்து மதிப்பீடுகளில் ஒன்று. இந்த முடிவு மட்டும் திருமணப் பொருத்தத்தைத் தீர்மானிக்காது.', 'This contributes to the score. This check alone does not decide the overall result.'),
    example, id);

export const matches = {
  dina: match('dina', b('மணமகளின் நட்சத்திரம் முதல் மணமகனின் நட்சத்திரம் வரை எண்ணி ஒன்பது கொண்ட குழுக்களில் ஒப்பிடுகிறது.', 'Counts stars from the bride’s to the groom’s in cycles of nine.'),
    b('மணமகளின் நட்சத்திரமே முதல் இடம். அடுத்த நட்சத்திரம் இரண்டாம் இடம் என்பதால் பொருந்தும்.', 'The bride’s star counts as one. The very next star counts as two and matches.')),
  gana: match('gana', b('ஒவ்வொரு நட்சத்திரத்திற்கும் மரபில் குறித்துள்ள குண வகைகளை ஒப்பிடுகிறது.', 'Compares the traditional temperament groups assigned to the two stars.'),
    b('ஒரே வகை என்றால் பொருந்தும். இது ஒருவரின் உண்மையான குணத்தை அளப்பதில்லை.', 'Two stars in the same group match. This does not measure someone’s actual personality.')),
  mahendra: match('mahendra', b('மணமகளின் நட்சத்திரத்திலிருந்து எண்ணும்போது மணமகனின் நட்சத்திரம் குறிப்பிட்ட இடங்களில் உள்ளதா என்று பார்க்கிறது.', 'Checks whether the groom’s star falls at certain positions counted from the bride’s star.'),
    b('மணமகளின் நட்சத்திரத்தை ஒன்றாக எண்ணி 4 அல்லது 7 வந்தால் பொருந்தும்.', 'Counts of four and seven are examples of matches, counting the bride’s star as one.')),
  streeDeergha: match('streeDeergha', b('மணமகளின் நட்சத்திரத்திலிருந்து மணமகனின் நட்சத்திரம் வரையிலான இடைவெளியைப் பார்க்கிறது.', 'Checks the distance from the bride’s star to the groom’s, including both ends.'),
    b('எண்ணிக்கை 12 என்றால் மத்திமம். 13 முதல் பொருந்தும்.', 'A count of 12 is moderate. A count of 13 or more matches.')),
  yoni: match('yoni', b('நட்சத்திரங்களுக்குரிய விலங்குச் சின்னங்களை மரபு அட்டவணையுடன் ஒப்பிடுகிறது.', 'Compares the animal symbols traditionally assigned to the two stars.'),
    b('ஒரே விலங்குச் சின்னம் என்றால் பொருந்தும். வேறு சின்னங்கள் என்றாலே பொருந்தாது என்று பொருள் இல்லை.', 'Identical symbols match. Different symbols may still give a moderate result.')),
  rashi: match('rashi', b('மணமகளின் இராசியிலிருந்து மணமகனின் இராசி வரை எண்ணுகிறது. ஒரே இராசி எனில் நட்சத்திர வரிசையும் பார்க்கப்படும்.', 'Counts signs from the bride’s to the groom’s. For the same sign, star order also matters.'),
    b('மணமகளின் இராசியிலிருந்து ஏழாவது இராசி என்றால் பொருந்தும்.', 'A groom’s sign seventh from the bride’s matches.')),
  rashiAdhipathi: match('rashiAdhipathi', b('ஒவ்வொரு இராசிக்கும் உரிய கிரகத்தை அதிபதி என்பார்கள். இருவரின் அதிபதிகளையும் ஒப்பிடுகிறது.', 'A sign’s traditional ruling planet is its Adhipathi. This compares the two ruling planets.'),
    b('ஒரே கிரகம் அல்லது நட்புக் கிரகங்கள் என்றால் பொருந்தும்.', 'The same ruler or a pair listed as friendly gives a match.')),
  vasyam: match('vasyam', b('இரு இராசிகளும் மரபுப்படி இணையாகக் கருதப்படுகிறதா எனப் பார்க்கிறது.', 'Checks the two signs against a traditional list of sign pairings.'),
    b('ஒருவரின் இராசிக்குரிய பட்டியலில் மற்றவரின் இராசி இருந்தாலே பொருந்தும்.', 'A match in either direction is enough. This does not measure affection.')),
  rajju: match('rajju', b('நட்சத்திரங்களை உடல் உறுப்புகளின் பெயர்களைக் கொண்ட குழுக்களாகப் பிரித்து ஒப்பிடுகிறது.', 'Compares the groups of the two stars. Each Rajju group is named after a part of the body.'),
    b('இருவரும் ஒரே ரஜ்ஜு வகை என்றால் பொருந்தாது. வெவ்வேறு வகை என்றால் பொருந்தும்.', 'Two stars in the same Rajju group fail this check. Different groups pass.')),
  vedhai: match('vedhai', b('மரபில் ஒன்றுக்கொன்று தடையாகக் குறிக்கப்பட்ட நட்சத்திர இணைகளைச் சரிபார்க்கிறது.', 'Checks whether the two stars form a pair traditionally listed as conflicting.'),
    b('இருவரின் நட்சத்திர இணை வேதைப் பட்டியலில் இல்லாவிட்டால் பொருந்தும்.', 'If the pair is absent from the conflict list, this check passes.')),
} satisfies Record<PoruthamId, Guide>;

const tools = {
  compatibility: entry('porutham', b('பத்து பொருத்தங்கள்', '10 Porutham'),
    b('இருவரின் பிறந்த நட்சத்திரம், இராசி ஆகியவற்றைக் கொண்டு பத்து மரபு விதிகளை ஒப்பிடுகிறோம்.', 'Ten traditional checks compare the two birth stars and Moon signs. Birth Lagna does not change this score.'),
    b('பொருந்தினால் 1, மத்திமம் என்றால் அரை, பொருந்தாவிட்டால் 0. நட்சத்திரக் குறி முக்கிய விதிகளைக் காட்டும். ரஜ்ஜு அல்லது வேதை பொருந்தாவிட்டால் மறுபரிசீலனை தேவை எனக் காட்டுவோம்.', 'A match earns one point, moderate earns half and a mismatch earns zero. Stars mark key checks. Only Rajju or Vedhai can override the total.'),
    b('8 மதிப்பெண் இருந்தாலும் ரஜ்ஜு பொருந்தவில்லை என்றால் அதைத் தனியே காட்டுவோம். இது உறவின் வெற்றிக்கான கணிப்பு அல்ல.', 'Even 8 out of 10 can carry a Rajju warning. This traditional guide cannot predict how a relationship will turn out.'), 'porutham compatibility matching பொருத்தம்'),
  wedding: entry('porutham', b('திருமண முகூர்த்தம்', 'Wedding Muhurtham'),
    b('திருமணம் நடக்கும் ஊரில் இருவருக்கும் ஏற்ற நேரத்தைத் தேடலாம். இது பத்துப் பொருத்த மதிப்பெண்ணிலிருந்து தனியானது.', 'Find a ceremony time at the wedding venue. This is separate from the couple’s compatibility score.'),
    b('பொதுத் தேடலில் தேதி மட்டும். அடிப்படை முறையில் இருவரின் நட்சத்திரம், இராசியும் சேரும். விரிவான முறையில் பிறந்த நேரம், ஊர் மூலம் லக்னமும் கிரக நிலைகளும் பார்க்கப்படும்.', 'General checks the date alone. Basic adds both birth stars and signs. Detailed uses birth times and places for additional rising-sign and planetary checks.'),
    b('ஒரு நேரத்தில் மட்டும் ராகு காலம் இருந்தால் அதே நாளின் பிற நேரங்களைப் பாருங்கள். கரிநாள் எனில் வேறு தேதியைத் தேடுங்கள்.', 'If Rahu Kalam blocks one slot, check the others. If Karinaal blocks the whole date, try another day.'), 'wedding marriage muhoortham'),
  measure: entry('vastu', b('மனையடி அளவு', 'Manaiyadi measurements'),
    b('அறையின் உள்ளளவை மரபு மனையடி அட்டவணையுடன் ஒப்பிடும் வழிகாட்டி.', 'This compares the inside dimensions of a room with a traditional table.'),
    b('சுவரின் தடிமனைச் சேர்க்காமல் ஒரு சுவரின் உட்புறத்திலிருந்து எதிர்ச் சுவரின் உட்புறம் வரை அளவிடுங்கள்.', 'Measure from one inside wall face to the opposite inside face. Leave out the thickness of the walls.'),
    b('12 அடி 6 அங்குலம் என்றால் அடியில் 12, அங்குலத்தில் 6 என இடுங்கள். இது கட்டுமானப் பாதுகாப்புப் பரிசோதனை அல்ல.', 'For 12 feet 6 inches, enter 12 under feet and 6 under inches. This guide does not assess building safety.'), 'manayadi vastu வாஸ்து'),
  entrance: entry('vastu', b('உச்சம், நீச்சம்', 'Entrance positions'),
    b('வீட்டின் ஒவ்வொரு பக்கத்தையும் எட்டு சம பாகங்களாகப் பிரிப்பதால் மொத்தம் 32 வாசல் இடங்கள் கிடைக்கும்.', 'Each of four sides has eight equal sections, giving 32 possible entrance positions.'),
    b('சுவரின் திசையைத் தேர்வு செய்யுங்கள். உச்சம் என்றால் மரபில் விரும்பும் இடம். நீச்சம் என்றால் தவிர்க்கும் இடம்.', 'Choose the facing wall. Ucham marks positions traditionally preferred for a door. Neecham marks those traditionally avoided.'),
    b('16 அடி சுவரில் ஒரு பாகம் 2 அடி. படத்தில் காட்டிய மூலையிலிருந்து எண்ணுங்கள்.', 'On a 16-foot wall, each section spans 2 feet. Count from the corner shown.'), 'ucham neecham vasal door வாசல்'),
  road: entry('vastu', b('தெருக்குத்து', 'Veedhi Shoola'),
    b('ஒரு சாலை நேராக வந்து மனையைச் சந்திப்பதே தெருக்குத்து.', 'A road points directly at a plot, as at the end of a T-junction.'),
    b('மரபு விளக்கம் சாலை எந்தப் பக்கத்திலிருந்து வருகிறது என்பதைப் பொறுத்து மாறும்.', 'Use the direction from which the road approaches the plot to read this traditional guide.'),
    b('சாலை உங்கள் வீட்டுக்கு முன்னால் குறுக்காக மட்டும் சென்றால் அது தெருக்குத்து அல்ல.', 'A street that simply runs across the front of your home does not point at it.'), 'therukkuthu plot வீதி சூலம்'),
  plan: entry('vastu', b('வரைபடத்தின் திசை', 'Plan orientation'),
    b('வரைபடத்தின் மேல் பக்கம் உண்மையில் எந்தத் திசையைச் சுட்டுகிறது என்பதே இங்கு தேவை.', 'Orientation tells the app which real direction the top of your floor plan represents.'),
    b('வரைபடத்தில் உள்ள வடக்கு அம்பைச் சரிபார்த்து மேல்பக்கத் திசையை அமைக்கவும்.', 'Look for the north arrow before setting the direction. The front door may face another way.'),
    b('வடக்கு அம்பு மேலே இருந்தால் வடக்கு என்பதைத் தேர்ந்தெடுங்கள்.', 'If the north arrow points up, choose north.'), 'compass rotation திசைகாட்டி'),
  hymn: entry('padhigam', b('பதிகம் என்றால் என்ன?', 'What is a Padhigam?'),
    b('ஒரே கருத்தை மையமாகக் கொண்ட பக்திப் பாடல்களின் தொகுப்பே பதிகம்.', 'A Padhigam is a set of devotional verses on a shared theme.'),
    b('விரும்பிய பாடலைத் திறந்து அதன் பொருள், எப்போது படிப்பது, எப்படிப் படிப்பது ஆகிய குறிப்புகளைப் பாருங்கள்.', 'Open a hymn to read its meaning and suggestions about when and how to recite it. Customs vary.'),
    b('முதன்முறை என்றால் ஒரு பாடலின் பொருளைப் படித்துவிட்டு மெதுவாகப் பாடிப் பாருங்கள்.', 'If you are new, read the meaning of one verse first, then try reciting it slowly.'), 'pathigam hymns prayer தேவாரம்'),
  special: entry('festivals', b('விரத நாட்கள்', 'Viratham days'),
    b('குறிப்பிட்ட திதி அல்லது நட்சத்திரத்தில் குடும்பங்கள் வழிபடும் நாட்கள். எல்லா நாட்களிலும் விரதம் இருக்க வேண்டியதில்லை.', 'These are observances and festivals. Practices vary by family and may include prayer rather than fasting.'),
    b('நிகழ்ச்சியின் பெயருக்கு அருகிலுள்ள தகவல் குறியைத் தொடுங்கள். இந்த நாட்கள் மட்டும் நல்ல நாள் மதிப்பெண்ணை மாற்றுவதில்லை.', 'Tap the info icon beside an observance in Viratham days. An observance by itself does not change the date rating.'),
    b('வழிபாட்டை நினைவில் வைக்க அந்த நாளை நாட்காட்டியில் சேர்க்கலாம். கோவில் நேரம் மாறலாம்.', 'Add a day to your calendar to remember a prayer. Check locally for temple hours.'), 'viratha naatkal fast festival observance'),
};

// Keep the explanation keyed by the same identifier as the calendar, including
// the monthly and annual observances which can share similar names.
const festivals = {
  tamilNewYear: b('சித்திரை முதல் நாள். தமிழ்ப் புத்தாண்டை வரவேற்கும் நாள்.', 'The first day of Chithirai marks the start of the Tamil year.'),
  pongal: b('அறுவடைக்காகச் சூரியனுக்கு நன்றி தெரிவித்து பொங்கல் வைக்கும் நாள்.', 'A harvest celebration when families cook Pongal in gratitude to the Sun.'),
  mattuPongal: b('வேளாண்மைக்கு உதவும் கால்நடைகளுக்கு நன்றி தெரிவிக்கும் நாள்.', 'A day to honour cattle for their part in farming.'),
  thaiPoosam: b('தை மாதத்தில் பூச நட்சத்திரத்தை ஒட்டி நடைபெறும் முருகன் விழா.', 'A Murugan festival around the Poosam star in the month of Thai.'),
  mahaShivaratri: b('இரவில் சிவனை வழிபடும் திருநாள். சிலர் இரவு முழுவதும் விழித்திருந்து வழிபடுவார்கள்.', 'A night dedicated to Shiva, often marked by prayers through the night.'),
  panguniUthiram: b('பங்குனி மாதத்தில் உத்திர நட்சத்திரத்தை ஒட்டிப் பல கோவில்களில் திருக்கல்யாணம் நடைபெறும் நாள்.', 'A Panguni festival when many temples celebrate divine weddings.'),
  aadiPerukku: b('ஆடி மாதம் 18ஆம் நாள் நீர்வளத்துக்கு நன்றி தெரிவிக்கும் விழா.', 'On the eighteenth day of Aadi, communities give thanks for water and rivers.'),
  navarathri: b('தேவியை வழிபடும் ஒன்பது இரவுகள். சில வீடுகளில் கொலு வைப்பார்கள்.', 'Nine nights of worship of the Goddess, often celebrated with displays of dolls called Golu.'),
  saraswatiPooja: b('கல்விக்கும் தொழிலுக்கும் நன்றி தெரிவித்து நூல்களையும் கருவிகளையும் வைத்து வழிபடும் நாள்.', 'A celebration of learning and work, often marked by placing books and tools for worship.'),
  vijayadashami: b('நவராத்திரியைத் தொடர்ந்து புதிய கல்வி அல்லது கலையைக் கற்கத் தொடங்கும் மரபுள்ள நாள்.', 'A day after the nine nights when many families begin lessons in a subject or art.'),
  deepavali: b('தீபங்கள் ஏற்றிக் கொண்டாடும் திருநாள். தமிழ்க் குடும்பங்களில் அதிகாலை எண்ணெய்க் குளியல் ஒரு வழக்கம்.', 'A festival of lights. Many Tamil families mark it with an early morning oil bath.'),
  vaikuntaEkadashi: b('பெருமாள் கோவில்களில் சொர்க்கவாசல் திறப்பு நடைபெறும் சிறப்பு ஏகாதசி.', 'A special Ekadashi marked in Vishnu temples by the opening of a ceremonial gateway.'),
  arudraDarisanam: b('மார்கழித் திருவாதிரையில் நடராஜரை வழிபடும் திருநாள்.', 'A Margazhi observance honouring Shiva as Nataraja, the cosmic dancer.'),
  soorasamharam: b('கந்த சஷ்டியில் முருகன் சூரபத்மனை வென்ற நிகழ்வை நினைவுகூரும் விழா.', 'A Kanda Shashti celebration of the story of Murugan’s victory over Surapadman.'),
  ramaNavami: b('இராமரின் பிறப்பைக் கொண்டாடும் நாள்.', 'A festival celebrating the birth of Rama.'),
  chitraPournami: b('சித்திரை மாத முழுநிலவு நாள். பல ஊர்களில் சிறப்பு வழிபாடு நடைபெறும்.', 'The full moon of Chithirai, marked by special prayers in many communities.'),
  akshayaTritiya: b('வளர்பிறை மூன்றாம் திதியில் தானம் செய்வதையும் புதிய தொடக்கங்களையும் சிலர் விரும்பும் நாள்.', 'A waxing third lunar day associated with giving and new beginnings.'),
  vaikasiVisakam: b('வைகாசி மாத விசாக நட்சத்திரத்தில் முருகனின் பிறப்பைக் கொண்டாடும் நாள்.', 'A celebration of Murugan’s birth around the Visakam star in Vaikasi.'),
  aadiPooram: b('ஆடியில் பூர நட்சத்திரத்தை ஒட்டி ஆண்டாளையும் அம்மனையும் வழிபடும் விழா.', 'An Aadi festival associated with Andal and worship of the Goddess.'),
  krishnaJayanthi: b('கண்ணனின் பிறப்பைக் கொண்டாடும் நாள். வீடுகளில் சிறு பாதச் சுவடுகள் இடும் வழக்கம் உண்டு.', 'A celebration of Krishna’s birth. Some families draw small footprints at home.'),
  maasiMagam: b('மாசி மாத மக நட்சத்திரத்தை ஒட்டிக் கோவில்களில் தீர்த்தவாரி நடைபெறும் நாள்.', 'A Maasi festival when temples may hold a ceremonial bathing procession.'),
  aadiAmavasai: b('ஆடி மாத அமாவாசையில் முன்னோரை நினைத்து வழிபடும் நாள்.', 'The new moon in Aadi, when families may remember their ancestors.'),
  thaiAmavasai: b('தை மாத அமாவாசையில் முன்னோரை நினைத்து வழிபடும் நாள்.', 'The new moon in Thai, often observed in memory of ancestors.'),
  mahalayaAmavasai: b('முன்னோரை நினைவுகூரும் மகாளய காலத்தின் இறுதி அமாவாசை.', 'The new moon closing the Mahalaya period of remembrance for ancestors.'),
  hanumanJayanthi: b('அனுமனின் பிறப்பைக் கொண்டாடும் திருநாள்.', 'A festival celebrating the birth of Hanuman.'),
  pournami: b('முழுநிலவு நாள். சிலர் மாலை நேரத்தில் வழிபடுவார்கள்.', 'Full moon day. Some families mark it with evening prayers.'),
  amavasai: b('நிலவு தெரியாத அமாவாசை நாள். முன்னோரை நினைவுகூரும் வழக்கம் உண்டு.', 'New moon day. Many families use it to remember ancestors.'),
  ekadashi: b('ஒவ்வொரு பிறையிலும் பதினொன்றாம் திதி. பெருமாள் வழிபாட்டுடன் தொடர்புடையது.', 'The eleventh lunar day of either half of the month, associated with Vishnu worship.'),
  pradosham: b('பதின்மூன்றாம் திதியில் மாலை நேரத்தில் சிவனை வழிபடும் வழக்கம்.', 'An evening observance for Shiva around the thirteenth lunar day.'),
  sankashti: b('தேய்பிறை நான்காம் திதியில் விநாயகரை வழிபடும் நாள். சந்திர உதயம் முக்கியமாகக் கருதப்படுகிறது.', 'A Ganesha observance on the waning fourth lunar day, often associated with moonrise.'),
  vinayakaChaturthi: b('வளர்பிறை நான்காம் திதியில் விநாயகரை வழிபடும் நாள். இது மாதந்தோறும் வரும்.', 'A monthly Ganesha observance on the fourth lunar day of the waxing Moon.'),
  shashti: b('ஆறாம் திதி. முருகனை வழிபடும் வழக்கம் உண்டு.', 'The sixth lunar day, often observed with prayers to Murugan.'),
  karthigai: b('கார்த்திகை நட்சத்திரம் வரும் நாளில் முருகனை வழிபடும் மாதாந்திர வழக்கம்.', 'A monthly Murugan observance when the Moon passes the Karthigai star.'),
  karthigaiDeepam: b('கார்த்திகை மாதத்தில் வீடுகளிலும் கோவில்களிலும் அகல் விளக்கு ஏற்றும் திருவிழா.', 'An annual festival of lamps lit in homes and temples during the month of Karthigai.'),
} satisfies Record<Exclude<SpecialId, 'karinaal'>, Bilingual>;

const observances = Object.fromEntries(Object.entries(festivals).map(([id, meaning]) => {
  const use = id === 'pradosham'
    ? b('செயலியில் காட்டுவது சூரிய மறைவுக்குப் பின் 2 மணி 24 நிமிடங்கள். கோவில் நேரம் மாறலாம்.', 'The app shows 2 hours 24 minutes after sunset. A temple’s schedule may differ.')
    : id === 'sankashti'
      ? b('இங்கு சந்திர உதய நேரம் தோராயமானது. உங்கள் ஊருக்கான நேரத்தைச் சரிபாருங்கள்.', 'Moonrise here is approximate. Confirm your local time if needed.')
      : b('உங்கள் ஊருக்கான தேதியைப் பாருங்கள். குடும்ப வழக்கமும் கோவில் நேரமும் மாறலாம்.', 'Use the date for your city. Family customs and temple schedules can vary.');
  return [id, entry('festivals', SPECIAL_DAYS[id], meaning, use,
    b('குடும்பத்துடன் திட்டமிட விரத நாட்களில் இந்த நாளைத் தேர்ந்து நாட்காட்டியில் சேர்க்கலாம்.', 'To plan with family, find this date in Viratham days and add it to your calendar.'), id)];
})) as Record<keyof typeof festivals, Guide>;

export const GUIDES = { ...timing, ...calendar, ...tools, ...matches, ...observances };
export type Topic = keyof typeof GUIDES;
export const relatedTopics: Partial<Record<Topic, Topic[]>> = {
  start: ['good', 'date', 'avoid'],
  good: ['gowri', 'muhurtham', 'avoid'],
  avoid: ['rahu', 'yama', 'kuligai'],
  sulam: ['varjyam'],
  gowri: ['good', 'varjyam', 'sulam'],
  muhurtham: ['lagna', 'varjyam', 'wedding'],
  panchangam: ['tithi', 'star', 'yoga', 'karana', 'nokku', 'dayYoga', 'seasons', 'method'],
  rasi: ['chandrashtama', 'chandra', 'birth'],
  birth: ['star', 'rasi', 'lagna'],
  anniversary: ['star', 'tithi'],
  lagna: ['units'],
  date: ['score', 'moon', 'karinaal', 'tara', 'chandra', 'wedding'],
  special: ['pournami', 'amavasai', 'ekadashi', 'pradosham', 'sankashti', 'vinayakaChaturthi', 'shashti', 'karthigai'],
  compatibility: Object.keys(matches) as PoruthamId[],
  wedding: ['tara', 'chandra', 'chandrashtama', 'lagna', 'karinaal'],
};

const normalise = (s: string) => s.normalize('NFC').toLowerCase().replace(/[\s-]+/g, '');
const index = (Object.keys(GUIDES) as Topic[]).map(topic => {
  const { title, aliases } = GUIDES[topic];
  return { topic, words: [title.ta, title.en, aliases, ...aliases.split(' ')].map(normalise) };
});
export function findTopics(query: string): Topic[] {
  const key = normalise(query);
  return index.filter(row => row.words.some(word => word.includes(key)))
    .sort((a, b) => Number(b.words.includes(key)) - Number(a.words.includes(key)))
    .map(row => row.topic);
}
