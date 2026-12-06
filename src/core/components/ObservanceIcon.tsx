import type { SpecialDay, SpecialId } from '../astro/specialDays';
import { colors } from '../theme';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon } from 'react-native-svg';

/** Display priority when a single compact calendar cell has multiple observances/festivals. */
const PRIORITY: SpecialId[] = [
  'deepavali',
  'pongal',
  'mattuPongal',
  'tamilNewYear',
  'vaikuntaEkadashi',
  'arudraDarisanam',
  'soorasamharam',
  'ramaNavami',
  'krishnaJayanthi',
  'hanumanJayanthi',
  'saraswatiPooja',
  'vijayadashami',
  'thaiPoosam',
  'mahaShivaratri',
  'panguniUthiram',
  'vaikasiVisakam',
  'chitraPournami',
  'akshayaTritiya',
  'aadiPerukku',
  'aadiPooram',
  'maasiMagam',
  'aadiAmavasai',
  'thaiAmavasai',
  'mahalayaAmavasai',
  'karthigaiDeepam',
  'navarathri',
  'pradosham',
  'ekadashi',
  'pournami',
  'amavasai',
  'vinayakaChaturthi',
  'sankashti',
  'shashti',
  'karthigai',
  'karinaal',
];

/** Picks the primary non-karinaal observance/festival for a calendar grid cell (or null). */
export function primaryObservance(specials: SpecialDay[]): SpecialId | null {
  for (const id of PRIORITY) {
    if (id === 'karinaal') continue;
    if (specials.some((s) => s.id === id)) return id;
  }
  return null;
}

export const OBSERVANCE_COLOR: Record<SpecialId, string> = {
  tamilNewYear: '#B4410B',
  pongal: '#C65102',
  mattuPongal: '#B7791F',
  thaiPoosam: '#B4410B',
  mahaShivaratri: '#6A1B9A',
  panguniUthiram: '#B4410B',
  aadiPerukku: '#0277BD',
  navarathri: '#AD1457',
  saraswatiPooja: '#8E24AA',
  vijayadashami: '#C68B00',
  deepavali: '#E65100',
  vaikuntaEkadashi: '#1565C0',
  arudraDarisanam: '#6A1B9A',
  soorasamharam: '#B4410B',
  ramaNavami: '#C65102',
  chitraPournami: '#C68B00',
  akshayaTritiya: '#B7791F',
  vaikasiVisakam: '#B4410B',
  aadiPooram: '#AD1457',
  krishnaJayanthi: '#1565C0',
  maasiMagam: '#0277BD',
  aadiAmavasai: '#37474F',
  thaiAmavasai: '#37474F',
  mahalayaAmavasai: '#37474F',
  hanumanJayanthi: '#D84315',
  pradosham: '#6A1B9A',
  vinayakaChaturthi: '#D84315',
  sankashti: '#D84315',
  shashti: '#B4410B',
  karthigai: '#B4410B',
  karthigaiDeepam: '#E65100',
  ekadashi: '#1565C0',
  pournami: '#C68B00',
  amavasai: '#37474F',
  karinaal: colors.bad,
};

export const MUHURTHAM_COLOR = '#B45309';

type Props = {
  id: SpecialId;
  size?: number;
  /** Use warm gold-on-maroon medallion palette when rendered on dark hero cards. */
  onDark?: boolean;
};

/** Circular temple-gold medallion backdrop used by rich illustrated devotional icons. */
function Medallion({ onDark, ring = '#D99B26', bg = '#FFF8E7' }: { onDark: boolean; ring?: string; bg?: string }) {
  return (
    <Circle
      cx="24"
      cy="24"
      r="22.2"
      fill={onDark ? '#4A1818' : bg}
      stroke={onDark ? '#F5C469' : ring}
      strokeWidth="1.8"
    />
  );
}

/**
 * Rich multi-color Sivakasi Tamil calendar miniature SVG medallions (48×48 viewBox).
 */
export default function ObservanceIcon({ id, size = 20, onDark = false }: Props) {
  switch (id) {
    case 'pradosham':
    case 'mahaShivaratri':
    case 'arudraDarisanam':
      // Decorated Sivalingam with vibhuti, bilva leaf & marigold garland (சிவலிங்கம்)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#7E22CE" bg="#FAF5FF" />
          {/* Bilva leaf on top */}
          <Path d="M24 7 C20 7.5 18 10 19.5 11.8 C21.5 11.2 23 10.2 24 8.8 Z" fill="#16A34A" />
          <Path d="M24 7 C28 7.5 30 10 28.5 11.8 C26.5 11.2 25 10.2 24 8.8 Z" fill="#15803D" />
          {/* Lingam shaft */}
          <Path d="M16.5 30 V17.5 C16.5 11.8 19.8 8.6 24 8.6 C28.2 8.6 31.5 11.8 31.5 17.5 V30 Z" fill="#2E2538" />
          {/* Subtle stone highlight */}
          <Path d="M19 26 V17.5 C19 13.8 20.8 11.4 23 10.8" fill="none" stroke="#6B5B7B" strokeWidth="1.4" strokeLinecap="round" opacity={0.7} />
          {/* 3 Tripundra vibhuti lines + kumkum tilak */}
          <Line x1="19.5" y1="15.8" x2="28.5" y2="15.8" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="19" y1="19.2" x2="29" y2="19.2" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="19.5" y1="22.6" x2="28.5" y2="22.6" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" />
          <Circle cx="24" cy="19.2" r="2.2" fill="#DC2626" stroke="#FEF08A" strokeWidth="0.7" />
          {/* Marigold flower garland */}
          <Path d="M16.2 25.5 Q24 30.8 31.8 25.5" fill="none" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" />
          <Circle cx="20" cy="27.6" r="1.4" fill="#FDE047" />
          <Circle cx="24" cy="28.6" r="1.5" fill="#EA580C" />
          <Circle cx="28" cy="27.6" r="1.4" fill="#FDE047" />
          {/* Avudaiyar pedestal with Gomukha spout */}
          <Path d="M9.5 30.2 H40.5 C41.4 30.2 41.6 31.8 40.6 32.5 L35.5 35.4 H12.5 L9.5 32.5 C8.6 31.8 8.7 30.2 9.5 30.2 Z" fill="#4C3B5C" />
          <Path d="M13.5 35.4 H34.5 L37 40.4 H11 Z" fill="#3B2D4A" />
        </Svg>
      );

    case 'ekadashi':
    case 'vaikuntaEkadashi':
    case 'ramaNavami':
    case 'krishnaJayanthi':
    case 'hanumanJayanthi':
      // Lord Perumal (Tirupati Venkateswara) with ornate golden crown, Thirunamam & garlands (பெருமாள்)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#D97706" bg="#FFFBEB" />
          {/* Radiant golden halo behind crown */}
          <Circle cx="24" cy="19" r="13.5" fill="#FDE68A" opacity={onDark ? 0.25 : 0.65} />
          {/* Flanking floral garlands */}
          <Path d="M10.5 29 C8.5 34 10.5 39 14.5 40.5" fill="none" stroke="#EA580C" strokeWidth="3.8" strokeLinecap="round" />
          <Path d="M37.5 29 C39.5 34 37.5 39 33.5 40.5" fill="none" stroke="#EA580C" strokeWidth="3.8" strokeLinecap="round" />
          <Circle cx="11" cy="34" r="1.8" fill="#FACC15" />
          <Circle cx="37" cy="34" r="1.8" fill="#FACC15" />
          {/* Ornate tall golden Kireetam crown */}
          <Path d="M16 23 L18.5 9.5 Q24 5.5 29.5 9.5 L32 23 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
          <Line x1="17.8" y1="14" x2="30.2" y2="14" stroke="#B45309" strokeWidth="1.2" />
          <Line x1="17" y1="18.2" x2="31" y2="18.2" stroke="#B45309" strokeWidth="1.2" />
          <Circle cx="24" cy="7.2" r="2" fill="#FBBF24" stroke="#B45309" strokeWidth="0.8" />
          <Circle cx="24" cy="16.2" r="1.6" fill="#DC2626" />
          {/* Dark stone face */}
          <Path d="M15.5 22.8 H32.5 V31.5 C32.5 37.2 28.6 40.8 24 40.8 C19.4 40.8 15.5 37.2 15.5 31.5 Z" fill="#231E26" />
          {/* Bright white & red Thirunamam */}
          <Path d="M18.8 23.8 V30.2 C18.8 32.8 21.1 34.4 24 34.4 C26.9 34.4 29.2 32.8 29.2 30.2 V23.8" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <Line x1="24" y1="24.2" x2="24" y2="32.4" stroke="#EF4444" strokeWidth="2.2" strokeLinecap="round" />
          {/* Serene smile */}
          <Path d="M21.4 37.2 Q24 38.8 26.6 37.2" fill="none" stroke="#FDE68A" strokeWidth="1.2" strokeLinecap="round" />
        </Svg>
      );

    case 'vinayakaChaturthi':
    case 'sankashti':
      // Lord Vinayagar — golden crown, orange face & ears, curved trunk & tilak (விநாயகர்)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#EA580C" bg="#FFF7ED" />
          {/* Golden Crown */}
          <Polygon points="24,6.5 16.5,16 31.5,16" fill="#F59E0B" stroke="#B45309" strokeWidth="1.1" />
          <Circle cx="24" cy="6.2" r="1.8" fill="#FBBF24" />
          {/* Large elephant ears */}
          <Path d="M15.5 17.5 C7.5 17 6.5 28.5 13 31 C15 31.6 16.5 29 16.5 25 Z" fill="#F97316" stroke="#C2410C" strokeWidth="1" />
          <Path d="M32.5 17.5 C40.5 17 41.5 28.5 35 31 C33 31.6 31.5 29 31.5 25 Z" fill="#F97316" stroke="#C2410C" strokeWidth="1" />
          {/* Head */}
          <Circle cx="24" cy="23.5" r="9.8" fill="#FB923C" stroke="#C2410C" strokeWidth="1" />
          {/* White eyes */}
          <Circle cx="20.4" cy="22.8" r="1.5" fill="#1F2937" />
          <Circle cx="27.6" cy="22.8" r="1.5" fill="#1F2937" />
          {/* Forehead vibhuti & red tilak */}
          <Line x1="20.5" y1="18.2" x2="27.5" y2="18.2" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
          <Circle cx="24" cy="20.4" r="1.5" fill="#DC2626" />
          {/* Graceful curved trunk */}
          <Path d="M24 25.5 C24 33.5 25.5 38.5 31.5 38.5 C34.2 38.5 35.5 36.8 34.5 34.8" fill="none" stroke="#EA580C" strokeWidth="4.6" strokeLinecap="round" />
          {/* Tusks */}
          <Path d="M19.5 28.5 L16.8 31.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <Path d="M28.5 28.5 L30.2 30.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          {/* Red silk dhoti / lotus base */}
          <Path d="M13 39.5 Q24 35.5 35 39.5" fill="none" stroke="#DC2626" strokeWidth="3.2" strokeLinecap="round" />
        </Svg>
      );

    case 'shashti':
    case 'karthigai':
    case 'thaiPoosam':
    case 'panguniUthiram':
    case 'soorasamharam':
    case 'vaikasiVisakam':
      // Lord Murugan — Radiant Golden Vel with Peacock Plumes (வேல் & மயில்)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#C2410C" bg="#FFF7ED" />
          {/* Peacock plumes fanning behind */}
          <Path d="M24 30 C13 28 9 19 11.5 13.5 C16.5 15 20.5 21 24 30 Z" fill="#0D9488" />
          <Path d="M24 30 C35 28 39 19 36.5 13.5 C31.5 15 27.5 21 24 30 Z" fill="#0F766E" />
          <Circle cx="14.5" cy="18.2" r="2.2" fill="#1D4ED8" stroke="#FACC15" strokeWidth="1" />
          <Circle cx="33.5" cy="18.2" r="2.2" fill="#1D4ED8" stroke="#FACC15" strokeWidth="1" />
          {/* Golden Vel leaf */}
          <Path d="M24 6 C30.5 14 31.8 20.5 24 28 C16.2 20.5 17.5 14 24 6 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.3" />
          {/* Vibhuti & kumkum on Vel */}
          <Line x1="20.4" y1="17" x2="27.6" y2="17" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <Line x1="20" y1="20.4" x2="28" y2="20.4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <Circle cx="24" cy="18.7" r="1.8" fill="#DC2626" />
          {/* Vel shaft & hilt */}
          <Line x1="24" y1="27.2" x2="24" y2="41.8" stroke="#B45309" strokeWidth="3.2" strokeLinecap="round" />
          <Line x1="18.5" y1="31" x2="29.5" y2="31" stroke="#D97706" strokeWidth="2.6" strokeLinecap="round" />
        </Svg>
      );

    case 'navarathri':
    case 'vijayadashami':
    case 'aadiPooram':
      // Goddess Amman — Golden crown, radiant face & pink lotus (அம்மன் / தாமரை)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#BE185D" bg="#FDF2F8" />
          {/* Golden crown */}
          <Polygon points="24,6.5 17,17 31,17" fill="#F59E0B" stroke="#B45309" strokeWidth="1.1" />
          <Circle cx="24" cy="6.2" r="1.7" fill="#FBBF24" />
          {/* Jasmine side garlands */}
          <Circle cx="15.5" cy="19.5" r="2.1" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.6" />
          <Circle cx="32.5" cy="19.5" r="2.1" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.6" />
          {/* Radiant face */}
          <Circle cx="24" cy="22.5" r="7.5" fill="#FCD34D" stroke="#D97706" strokeWidth="1" />
          <Circle cx="24" cy="20.6" r="1.5" fill="#DC2626" />
          <Circle cx="21.4" cy="22.8" r="1.1" fill="#1F2937" />
          <Circle cx="26.6" cy="22.8" r="1.1" fill="#1F2937" />
          <Path d="M22 25.8 Q24 27.2 26 25.8" fill="none" stroke="#B91C1C" strokeWidth="1.1" strokeLinecap="round" />
          {/* Blooming pink lotus */}
          <Path d="M24 29 C16 29.5 10 34 9.5 38.5 C15 39 20 38 24 35.5 Z" fill="#EC4899" />
          <Path d="M24 29 C32 29.5 38 34 38.5 38.5 C33 39 28 38 24 35.5 Z" fill="#DB2777" />
          <Path d="M24 29.5 C20.5 33.5 20.5 38 24 41.2 C27.5 38 27.5 33.5 24 29.5 Z" fill="#F472B6" />
        </Svg>
      );

    case 'saraswatiPooja':
      // Saraswati & Ayudha Pooja — Open Sacred Book + Lotus bloom (சரஸ்வதி பூஜை)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#7E22CE" bg="#FAF5FF" />
          {/* Pink lotus above */}
          <Path d="M24 8 C27.5 12.8 27.5 16.5 24 20 C20.5 16.5 20.5 12.8 24 8 Z" fill="#EC4899" />
          <Path d="M24 20 C19 17.8 16 15.2 14.5 12.5 C18.5 13 21.5 15.5 24 20 Z" fill="#F472B6" />
          <Path d="M24 20 C29 17.8 32 15.2 33.5 12.5 C29.5 13 26.5 15.5 24 20 Z" fill="#DB2777" />
          {/* Open sacred book */}
          <Path
            d="M9.5 23.5 Q16.8 21.2 24 24.8 Q31.2 21.2 38.5 23.5 V37.2 Q31.2 35 24 38.6 Q16.8 35 9.5 37.2 Z"
            fill="#FFFFFF"
            stroke="#7E22CE"
            strokeWidth="1.8"
          />
          <Line x1="24" y1="24.8" x2="24" y2="38.2" stroke="#7E22CE" strokeWidth="1.6" />
          <Line x1="13.5" y1="27.8" x2="20.5" y2="28.6" stroke="#C084FC" strokeWidth="1.4" strokeLinecap="round" />
          <Line x1="27.5" y1="28.6" x2="34.5" y2="27.8" stroke="#C084FC" strokeWidth="1.4" strokeLinecap="round" />
        </Svg>
      );

    case 'deepavali':
    case 'karthigaiDeepam':
      // Glowing Brass Vilakku / Diya with sparkles (தீபாவளி / கார்த்திகை தீபம்)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#EA580C" bg="#FFF7ED" />
          {/* Sparkles */}
          <G stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round">
            <Line x1="11" y1="12" x2="11" y2="16.5" />
            <Line x1="8.8" y1="14.2" x2="13.2" y2="14.2" />
            <Line x1="37" y1="12" x2="37" y2="16.5" />
            <Line x1="34.8" y1="14.2" x2="39.2" y2="14.2" />
          </G>
          {/* Radiant flame */}
          <Path d="M24 7 C29.5 14 30.2 19.5 24 25 C17.8 19.5 18.5 14 24 7 Z" fill="#F97316" />
          <Path d="M24 12.5 C27 16.2 27.4 19.6 24 23 C20.6 19.6 21 16.2 24 12.5 Z" fill="#FDE047" />
          <Circle cx="24" cy="20.2" r="2" fill="#FFFBEB" />
          {/* Brass Diya bowl */}
          <Path d="M9 26.8 C12 36.2 17.8 39 24 39 C30.2 39 36 36.2 39 26.8 Z" fill="#D97706" stroke="#92400E" strokeWidth="1.2" />
          <Path d="M15 31 Q24 34.5 33 31" fill="none" stroke="#FEF3C7" strokeWidth="1.6" strokeLinecap="round" />
          <Circle cx="24" cy="35.2" r="1.6" fill="#DC2626" />
        </Svg>
      );

    case 'pongal':
    case 'mattuPongal':
      // Overflowing Pongal Pot with Sugarcane & Rising Sun (பொங்கல்)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#EA580C" bg="#FFFBEB" />
          {/* Rising golden sun */}
          <Circle cx="24" cy="14" r="7" fill="#FBBF24" />
          {/* Sugarcane stalks */}
          <Line x1="12" y1="38" x2="15" y2="12" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" />
          <Line x1="36" y1="38" x2="33" y2="12" stroke="#15803D" strokeWidth="2.8" strokeLinecap="round" />
          {/* Overflowing white milk foam */}
          <Circle cx="19" cy="19.5" r="3.6" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.8" />
          <Circle cx="24" cy="17.8" r="4.2" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.8" />
          <Circle cx="29" cy="19.5" r="3.6" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.8" />
          {/* Terracotta/brass Pongal pot */}
          <Ellipse cx="24" cy="31.5" rx="11.5" ry="9" fill="#C2410C" stroke="#7C2D12" strokeWidth="1.2" />
          <Line x1="16.5" y1="22.8" x2="31.5" y2="22.8" stroke="#9A3412" strokeWidth="3.2" strokeLinecap="round" />
          <Path d="M14.5 30.8 Q24 34.5 33.5 30.8" fill="none" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" />
        </Svg>
      );

    case 'tamilNewYear':
    case 'akshayaTritiya':
      // Purnakumbha / Golden Kalasam with mango leaves & coconut (தமிழ் புத்தாண்டு / அட்சய திருதியை)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#D97706" bg="#FFFBEB" />
          {/* Mango leaves */}
          <Path d="M21 19 C13 17 9 12.5 10 9.8 C13.5 10.2 17.8 13.5 21.2 18 Z" fill="#16A34A" />
          <Path d="M27 19 C35 17 39 12.5 38 9.8 C34.5 10.2 30.2 13.5 26.8 18 Z" fill="#15803D" />
          {/* Coconut */}
          <Ellipse cx="24" cy="14.2" rx="5.5" ry="6.2" fill="#92400E" />
          {/* Brass pot */}
          <Path d="M16.5 20.5 H31.5 L29.5 23.5 H18.5 Z" fill="#D97706" />
          <Path d="M18.5 23.5 C13 26 12.5 34.2 17 38.8 H31 C35.5 34.2 35 26 29.5 23.5 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
          <Circle cx="24" cy="31" r="2.5" fill="#DC2626" stroke="#FEF08A" strokeWidth="0.9" />
        </Svg>
      );

    case 'aadiPerukku':
    case 'maasiMagam':
      // Sacred River/Sea Waves + Floating Glowing Lamp (ஆடிப்பெருக்கு / மாசி மகம்)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#0284C7" bg="#F0F9FF" />
          <Path d="M24 8.5 C27.5 13.5 28 17.2 24 21 C20 17.2 20.5 13.5 24 8.5 Z" fill="#F59E0B" />
          <Path d="M15.5 22 C17.5 27 20.5 28.2 24 28.2 C27.5 28.2 30.5 27 32.5 22 Z" fill="#EA580C" />
          <Path d="M8 32.5 Q13.5 28.5 19 32.5 T30 32.5 T40 32.5" fill="none" stroke="#0284C7" strokeWidth="3.2" strokeLinecap="round" />
          <Path d="M9.5 38 Q14.5 34.5 19.5 38 T29.5 38 T38.5 38" fill="none" stroke="#0369A1" strokeWidth="3" strokeLinecap="round" />
        </Svg>
      );

    case 'pournami':
    case 'chitraPournami':
      // Classic Tamil Calendar Full Moon (பௌர்ணமி — bright hollow/glowing circle)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Circle
            cx="24"
            cy="24"
            r="18.5"
            fill={onDark ? '#FEF08A' : '#FFFDF0'}
            stroke={onDark ? '#F5C469' : '#1D4ED8'}
            strokeWidth="3.2"
          />
          <Circle cx="24" cy="24" r="12.5" fill="#FEF3C7" opacity={0.65} />
        </Svg>
      );

    case 'amavasai':
    case 'aadiAmavasai':
    case 'thaiAmavasai':
    case 'mahalayaAmavasai':
      // Classic Tamil Calendar New Moon (அமாவாசை — solid dark navy disc)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Circle
            cx="24"
            cy="24"
            r="18.5"
            fill="#1E293B"
            stroke={onDark ? '#F5C469' : '#475569'}
            strokeWidth="2.8"
          />
        </Svg>
      );

    case 'karinaal':
    default:
      // Classic Tamil Calendar Karinaal radiant warning sun (கரிநாள்)
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Medallion onDark={onDark} ring="#DC2626" bg="#FEF2F2" />
          <Circle cx="24" cy="24" r="9.5" fill="#F97316" stroke="#DC2626" strokeWidth="1.5" />
          <G stroke="#EA580C" strokeWidth="2.4" strokeLinecap="round">
            <Line x1="24" y1="7" x2="24" y2="11.5" />
            <Line x1="24" y1="36.5" x2="24" y2="41" />
            <Line x1="7" y1="24" x2="11.5" y2="24" />
            <Line x1="36.5" y1="24" x2="41" y2="24" />
            <Line x1="12" y1="12" x2="15.2" y2="15.2" />
            <Line x1="32.8" y1="32.8" x2="36" y2="36" />
            <Line x1="36" y1="12" x2="32.8" y2="15.2" />
            <Line x1="15.2" y1="32.8" x2="12" y2="36" />
          </G>
        </Svg>
      );
  }
}

/**
 * Classic Sivakasi Tamil Calendar Subha Muhurtham medallion:
 * Tamil bride & groom in festive silk attire with Mangala Kalasam (சுப முகூர்த்தம்).
 */
export function MuhurthamIcon({ size = 20, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Medallion onDark={onDark} ring="#BE185D" bg="#FFF1F2" />
      {/* Soft festive pink heart-halo behind couple */}
      <Path
        d="M24 38 C13 31 9.5 23 11.5 16.5 C13.2 11.5 19.5 11 24 15.8 C28.5 11 34.8 11.5 36.5 16.5 C38.5 23 35 31 24 38 Z"
        fill="#FBCFE8"
        opacity={onDark ? 0.35 : 0.75}
      />
      {/* Groom (left) */}
      <Circle cx="17.5" cy="18.2" r="4.6" fill="#FDBA74" />
      <Path d="M13 17.8 C13 14 15.2 12.8 17.8 13 C20 13.2 21.5 14.5 21.8 16.5 C19.5 15.6 15.5 16 13 17.8 Z" fill="#1F2937" />
      <Path d="M11.5 35.5 C11.8 28.5 14 24.2 18.2 24.2 C21.2 24.2 22.8 26.8 23.2 35.5 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1" />
      {/* Groom floral garland */}
      <Path d="M14.5 25 Q18 29.5 21.5 25" fill="none" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" />
      {/* Bride (right) */}
      <Circle cx="30.5" cy="19" r="4.4" fill="#FDBA74" />
      <Path d="M26.2 18.4 C26.6 14.5 29 13.4 31.6 14 C34 14.6 35.2 16.8 35 20.2 C33.4 17.5 29.5 16.8 26.2 18.4 Z" fill="#1F2937" />
      {/* Jasmine flowers in bride's hair */}
      <Circle cx="34.2" cy="16.2" r="1.5" fill="#FFFFFF" />
      <Circle cx="35.2" cy="18.6" r="1.4" fill="#FFFFFF" />
      <Circle cx="29.4" cy="18.2" r="0.9" fill="#DC2626" />
      <Path d="M24.8 35.5 C25.2 27.2 27.2 24.6 30.5 24.6 C34.5 24.6 36.2 28.8 36.5 35.5 Z" fill="#BE185D" stroke="#F59E0B" strokeWidth="1" />
      {/* Bride floral garland */}
      <Path d="M26.8 25.5 Q30.2 30 33.8 25.5" fill="none" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
      {/* Small golden Mangala Kalasam at bottom center */}
      <Circle cx="24" cy="35.8" r="3.4" fill="#F59E0B" stroke="#B45309" strokeWidth="0.9" />
      <Circle cx="24" cy="31.8" r="1.7" fill="#92400E" />
    </Svg>
  );
}
