import Svg, { Circle, Line, Rect } from 'react-native-svg';

type Props = {
  size?: number;
  color?: string;
};

/**
 * Compact South Indian 12-house Rasi Chakra (ராசி கட்டம்) emblem for Rasi Palan.
 */
export default function RasiChakraIcon({ size = 24, color = '#5B21B6' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect
        x={2}
        y={2}
        width={20}
        height={20}
        rx={2.5}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
      />
      {/* Outer ring grid lines creating the 12 surrounding houses */}
      <Line x1={7} y1={2} x2={7} y2={22} stroke={color} strokeWidth={1.3} />
      <Line x1={17} y1={2} x2={17} y2={22} stroke={color} strokeWidth={1.3} />
      <Line x1={2} y1={7} x2={22} y2={7} stroke={color} strokeWidth={1.3} />
      <Line x1={2} y1={17} x2={22} y2={17} stroke={color} strokeWidth={1.3} />
      <Line x1={12} y1={2} x2={12} y2={7} stroke={color} strokeWidth={1.3} />
      <Line x1={12} y1={17} x2={12} y2={22} stroke={color} strokeWidth={1.3} />
      <Line x1={2} y1={12} x2={7} y2={12} stroke={color} strokeWidth={1.3} />
      <Line x1={17} y1={12} x2={22} y2={12} stroke={color} strokeWidth={1.3} />
      {/* Center subtle star/bindu */}
      <Circle cx={12} cy={12} r={2} fill={color} opacity={0.85} />
    </Svg>
  );
}
