import Svg, { Circle, Path } from 'react-native-svg';

type Props = {
  size?: number;
};

/**
 * Traditional Tamil Thirumangalyam (மாங்கல்யம்) emblem for திருமணப் பொருத்தம்:
 * turmeric-gold sacred thread (மஞ்சள் கயிறு) with flanking gold beads and
 * a classic golden pendant accented with a subtle kumkum dot.
 */
export default function MangalyamIcon({ size = 28 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      {/* Sacred turmeric thread (மஞ்சள் கயிறு) */}
      <Path
        d="M3.5 5.5 C5 12.2 8.8 16 14 16 C19.2 16 23 12.2 24.5 5.5"
        fill="none"
        stroke="#D97706"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      {/* Subtle inner turmeric highlight */}
      <Path
        d="M4.2 5.5 C5.6 11.4 9 14.9 14 14.9 C19 14.9 22.4 11.4 23.8 5.5"
        fill="none"
        stroke="#FACC15"
        strokeWidth={0.9}
        strokeLinecap="round"
      />

      {/* Flanking auspicious gold beads (குண்டு) */}
      <Circle cx={9.1} cy={15.2} r={1.8} fill="#F59E0B" stroke="#92400E" strokeWidth={0.8} />
      <Circle cx={18.9} cy={15.2} r={1.8} fill="#F59E0B" stroke="#92400E" strokeWidth={0.8} />

      {/* Traditional pendant bail ring */}
      <Circle cx={14} cy={15.9} r={1.5} fill="#F59E0B" stroke="#92400E" strokeWidth={0.8} />

      {/* Classic Tamil Thirumangalyam golden pendant */}
      <Path
        d="M14 16.9 C17.6 17.8 19.6 20.6 17.6 23.2 C16.4 24.8 15 25.4 14 25.8 C13 25.4 11.6 24.8 10.4 23.2 C8.4 20.6 10.4 17.8 14 16.9 Z"
        fill="#F59E0B"
        stroke="#92400E"
        strokeWidth={1.0}
        strokeLinejoin="round"
      />
      {/* Subtle gold inner crest */}
      <Path
        d="M14 18.6 C16 19.2 17.1 20.9 16 22.4 C15.3 23.3 14.5 23.7 14 23.9 C13.5 23.7 12.7 23.3 12 22.4 C10.9 20.9 12 19.2 14 18.6 Z"
        fill="#FDE047"
        opacity={0.7}
      />
      {/* Tiny auspicious kumkum / ruby center dot */}
      <Circle cx={14} cy={21.1} r={1.35} fill="#BE123C" />
      <Circle cx={13.6} cy={20.7} r={0.35} fill="#FFE4E6" />
    </Svg>
  );
}
