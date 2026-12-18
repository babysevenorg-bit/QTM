import React from 'react';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../../theme';

export function CountdownRing({
  total, remaining, size = 36,
}: { total: number; remaining: number; size?: number }) {
  const stroke = 3;
  const r = (size - stroke * 2) / 2;
  const circumference = 2 * Math.PI * r;
  const progress = Math.max(0, Math.min(1, remaining / total));
  const color = progress > 0.35 ? colors.accent : progress > 0.12 ? colors.push : colors.down;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={size / 2} cy={size / 2} r={r}
        stroke={colors.border} strokeWidth={stroke} fill="none"
      />
      <Circle
        cx={size / 2} cy={size / 2} r={r}
        stroke={color} strokeWidth={stroke} fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - progress)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}
