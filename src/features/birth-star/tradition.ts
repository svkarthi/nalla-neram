import type { Bilingual } from '@core/i18n';
import { NAKSHATRA_GANA } from '../porutham/logic';

const pair = (ta: string, en: string): Bilingual => ({ ta, en });

// Render the written Tamil syllable consistently across stars.
// D distinguishes ட from dental த (Th). Double vowels mark aa, ee and oo.
const roman: Record<string, string> = {
  அ: 'A', ஈ: 'Ee', உ: 'U', ஏ: 'E', ஓ: 'O',
  க: 'Ka', கா: 'Kaa', கீ: 'Kee', கூ: 'Koo', கே: 'Ke', கோ: 'Ko',
  ங: 'Nga', ச: 'Cha', சா: 'Chaa', சீ: 'Chee', சு: 'Chu', சே: 'Che', சோ: 'Cho', ஞ: 'Nya',
  ட: 'Da', டா: 'Daa', டீ: 'Dee', டூ: 'Doo', டே: 'De', டோ: 'Do', ண: 'Na',
  த: 'Tha', தா: 'Thaa', தீ: 'Thee', தூ: 'Thoo', தே: 'The', தோ: 'Tho',
  நா: 'Naa', நீ: 'Nee', நூ: 'Noo', நே: 'Ne', நோ: 'No',
  பா: 'Paa', பீ: 'Pee', பூ: 'Poo', பே: 'Pe', போ: 'Po',
  மா: 'Maa', மீ: 'Mee', மூ: 'Moo', மே: 'Me', மோ: 'Mo',
  யா: 'Yaa', யீ: 'Yee', யூ: 'Yoo', யே: 'Ye', யோ: 'Yo',
  ரா: 'Raa', ரீ: 'Ree', ரூ: 'Roo', ரே: 'Re', ரோ: 'Ro',
  லா: 'Laa', லீ: 'Lee', லூ: 'Loo', லே: 'Le', லோ: 'Lo',
  வா: 'Vaa', வீ: 'Vee', வூ: 'Voo', வே: 'Ve', வோ: 'Vo',
  ஹா: 'Haa', ஹீ: 'Hee', ஹூ: 'Hoo', ஹே: 'He', ஹோ: 'Ho',
  ஜ: 'Ja', ஜா: 'Jaa', ஜீ: 'Jee', ஷ: 'Sha', ஸா: 'Saa', ஸீ: 'See', ஸூ: 'Soo', ஸே: 'Se', ஸோ: 'So',
};

const sounds = [
  'சு சே சோ லா',
  'லீ லூ லே லோ',
  'அ ஈ உ ஏ',
  'ஓ வா வீ வூ',
  'வே வோ கா கீ',
  'கூ க ங ச',
  'கே கோ ஹா ஹீ',
  'ஹூ ஹே ஹோ டா',
  'டீ டூ டே டோ',
  'மா மீ மூ மே',
  'மோ டா டீ டூ',
  'டே டோ பா பீ',
  'பூ ஷ ண ட',
  'பே போ ரா ரீ',
  'ரூ ரே ரோ தா',
  'தீ தூ தே தோ',
  'நா நீ நூ நே',
  'நோ யா யீ யூ',
  'யே யோ பா பீ',
  'பூ தா பா டா',
  'பே போ ஜா ஜீ',
  'கீ கூ கே கோ',
  'கா கீ கூ கே',
  'கோ ஸா ஸீ ஸூ',
  'ஸே ஸோ தா தீ',
  'தூ த ஜ ஞ',
  'தே தோ சா சீ',
];

// Deity from Kannan Panchangam. Trees and colours follow AstroVed's Tamil
// list. Animal names follow the conventional Porutham Yoni classification.
const associations = [
  ['அஸ்வினி குமாரர்கள்|Ashvini twins', 'எட்டி|Etti', 'குதிரை|Horse', 'சாமந்தி|Chrysanthemum', 0],
  ['துர்கை|Durga', 'நெல்லி|Indian gooseberry', 'யானை|Elephant', 'முல்லை|Mullai jasmine', 0],
  ['அக்னி|Agni', 'அத்தி|Cluster fig', 'ஆடு|Goat', 'செவ்வரளி|Red oleander', 0],
  ['பிரம்மா|Brahma', 'நாவல்|Jamun', 'பாம்பு|Snake', 'பவளமல்லி|Night-flowering jasmine', 1],
  ['சந்திரன்|Chandra', 'கருங்காலி|Ebony', 'பாம்பு|Snake', 'ஜாதி மல்லி|Jathi jasmine', 1],
  ['சிவன்|Shiva', 'செங்கருங்காலி|Red cutch', 'நாய்|Dog', 'வில்வப் பூ|Bael flower', 2],
  ['அதிதி|Aditi', 'மூங்கில்|Bamboo', 'பூனை|Cat', 'மரிக்கொழுந்து|Marikozhundhu', 3],
  ['குரு|Guru', 'அரசு|Sacred fig', 'ஆடு|Goat', 'பன்னீர் மலர்|Paneer flower', 1],
  ['நாகம்|Naga', 'புன்னை|Punnai', 'பூனை|Cat', 'செவ்வரளி|Red oleander', 1],
  ['பித்ருக்கள்|Ancestors', 'ஆல்|Banyan', 'எலி|Rat', 'மல்லிகை|Jasmine', 0],
  ['பார்வதி|Parvati', 'பலாசு|Flame of the forest', 'எலி|Rat', 'தாமரை|Lotus', 0],
  ['சூரியன்|Surya', 'அலரி|Oleander', 'பசு|Cow', 'கதம்பம்|Kadambam', 4],
  ['சவிதா|Savita', 'வேலம்|Velam', 'எருமை|Buffalo', 'வெண்தாமரை|White lotus', 2],
  ['விஸ்வகர்மா|Vishvakarma', 'வில்வம்|Bael', 'புலி|Tiger', 'மந்தாரை|Mandaarai', 2],
  ['வாயு|Vayu', 'மருது|Marudhu', 'எருமை|Buffalo', 'மஞ்சள் அரளி|Yellow oleander', 1],
  ['முருகன்|Murugan', 'விளா|Wood apple', 'புலி|Tiger', 'இருவாட்சி|Iruvatchi jasmine', 5],
  ['லக்ஷ்மி|Lakshmi', 'மகிழம்|Spanish cherry', 'மான்|Deer', 'செம்முல்லை|Semmullai', 0],
  ['இந்திரன்|Indra', 'பிராய்|Piraai', 'மான்|Deer', 'பன்னீர் ரோஜா|Fragrant rose', 6],
  ['நிர்ருதி|Nirriti', 'மரா|Maraa', 'நாய்|Dog', 'வெண்சங்கு மலர்|White butterfly pea', 7],
  ['வருணன்|Varuna', 'வஞ்சி|Vanchi', 'குரங்கு|Monkey', 'விருட்சி|Ixora', 7],
  ['சூரியன்|Surya', 'பலா|Jackfruit', 'கீரி|Mongoose', 'சம்பங்கி|Tuberose', 5],
  ['விஷ்ணு|Vishnu', 'எருக்கு|Crown flower plant', 'குரங்கு|Monkey', 'ரோஜா|Rose', 8],
  ['வசுக்கள்|Vasus', 'வன்னி|Vanni', 'சிங்கம்|Lion', 'செண்பகம்|Champak', 8],
  ['வருணன்|Varuna', 'கடம்பு|Kadamba', 'குதிரை|Horse', 'நீலோற்பலம்|Blue water lily', 7],
  ['குபேரன்|Kubera', 'தேமா|Themaa', 'சிங்கம்|Lion', 'வெள்ளரளி|White oleander', 8],
  ['காமதேனு|Kamadhenu', 'வேம்பு|Neem', 'பசு|Cow', 'நந்தியாவட்டம்|Crape jasmine', 7],
  ['சனி|Shani', 'இலுப்பை|Mahua', 'யானை|Elephant', 'செம்பருத்தி|Hibiscus', 5],
] as const;

const colours = [
  [pair('இளஞ்சிவப்பு', 'Pink'), '#F4A2BA'], [pair('வெள்ளை', 'White'), '#FFFFFF'],
  [pair('பச்சை', 'Green'), '#448E55'], [pair('கிளிப்பச்சை', 'Parrot green'), '#76AC42'],
  [pair('வெளிர்பச்சை', 'Light green'), '#B6DA94'], [pair('வெளிர்மஞ்சள்', 'Light yellow'), '#F8E294'],
  [pair('நீலம்', 'Blue'), '#3779C5'], [pair('மஞ்சள்', 'Yellow'), '#F0C945'],
  [pair('கருநீலம்', 'Dark blue'), '#253E76'],
] as const;

// Vimshottari lords, with the corresponding traditional Navaratna.
const lords = [
  [pair('கேது', 'Ketu'), pair('வைடூரியம்', 'Cat’s eye')],
  [pair('சுக்கிரன்', 'Venus'), pair('வைரம்', 'Diamond')],
  [pair('சூரியன்', 'Sun'), pair('மாணிக்கம்', 'Ruby')],
  [pair('சந்திரன்', 'Moon'), pair('முத்து', 'Pearl')],
  [pair('செவ்வாய்', 'Mars'), pair('பவளம்', 'Red coral')],
  [pair('ராகு', 'Rahu'), pair('கோமேதகம்', 'Hessonite')],
  [pair('குரு', 'Jupiter'), pair('புஷ்பராகம்', 'Yellow sapphire')],
  [pair('சனி', 'Saturn'), pair('நீலம்', 'Blue sapphire')],
  [pair('புதன்', 'Mercury'), pair('மரகதம்', 'Emerald')],
];
const ganas = [pair('தேவ கணம்', 'Deva'), pair('மனித கணம்', 'Manushya'), pair('ராட்சச கணம்', 'Rakshasa')];

function bilingual(value: string) {
  const [ta, en] = value.split('|');
  return pair(ta, en);
}

export function birthStarTradition(nakshatra: number) {
  const tamil = sounds[nakshatra];
  const [deity, tree, animal, flower, colourIndex] = associations[nakshatra];
  const [colour, swatch] = colours[colourIndex];
  const [lord, gemstone] = lords[nakshatra % lords.length];
  return {
    syllables: tamil.split(' ').map(ta => pair(ta, roman[ta])),
    deity: bilingual(deity), tree: bilingual(tree), animal: bilingual(animal), flower: bilingual(flower),
    colour, swatch, lord, gemstone, ganam: ganas[NAKSHATRA_GANA[nakshatra]],
  };
}
