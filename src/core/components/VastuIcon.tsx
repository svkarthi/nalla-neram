import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

type Props = {
  size?: number;
  color?: string;
};

/**
 * Compact Vastu emblem: pitched home roof framing a balanced 3x3 Vastu mandala
 * grid with a subtle golden Eeshanya (North-East) corner highlight.
 */
export default function VastuIcon({ size = 26, color = '#8A5A00' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Subtle N/S/E/W cardinal direction ticks */}
      <Line x1={12} y1={1} x2={12} y2={2.7} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={12} y1={21.3} x2={12} y2={23} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={1} y1={13} x2={2.7} y2={13} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={21.3} y1={13} x2={23} y2={13} stroke={color} strokeWidth={1.5} strokeLinecap="round" />

      {/* Traditional pitched roof */}
      <Path
        d="M3.8 10.6 L12 3.8 L20.2 10.6"
        fill="none"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Home base + 3x3 Vastu Purusha mandala grid */}
      <Rect
        x={5.8}
        y={10.2}
        width={12.4}
        height={10}
        rx={1.4}
        fill="#FFFBEB"
        stroke={color}
        strokeWidth={1.5}
      />
      <Line x1={9.9} y1={10.2} x2={9.9} y2={20.2} stroke={color} strokeWidth={1.0} opacity={0.75} />
      <Line x1={14.1} y1={10.2} x2={14.1} y2={20.2} stroke={color} strokeWidth={1.0} opacity={0.75} />
      <Line x1={5.8} y1={13.5} x2={18.2} y2={13.5} stroke={color} strokeWidth={1.0} opacity={0.75} />
      <Line x1={5.8} y1={16.9} x2={18.2} y2={16.9} stroke={color} strokeWidth={1.0} opacity={0.75} />

      {/* Auspicious Eeshanya (North-East) corner dot + center Brahma Sthan */}
      <Circle cx={16.15} cy={11.85} r={1.1} fill="#15803D" />
      <Circle cx={12} cy={15.2} r={1.05} fill="#D97706" />
    </Svg>
  );
}
