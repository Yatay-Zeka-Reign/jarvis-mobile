import React from 'react';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { C } from '../theme';

const rad = (d: number) => (d * Math.PI) / 180;
export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number) {
  const x0 = cx + r * Math.cos(rad(a0)), y0 = cy + r * Math.sin(rad(a0));
  const x1 = cx + r * Math.cos(rad(a1)), y1 = cy + r * Math.sin(rad(a1));
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${(a1 - a0) % 360 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** Uygulama simgesiyle aynı tasarımın küçük SVG sürümü */
export function ArcLogo({ size = 36, color = C.cyan }: { size?: number; color?: string }) {
  const ticks = Array.from({ length: 36 }, (_, i) => {
    const a = rad(i * 10 - 90), long = i % 3 === 0, r1 = long ? 43 : 45, r2 = 49;
    return <Line key={i} x1={50 + r1 * Math.cos(a)} y1={50 + r1 * Math.sin(a)} x2={50 + r2 * Math.cos(a)} y2={50 + r2 * Math.sin(a)} stroke={color} strokeWidth={long ? 2 : 1.2} opacity={long ? 1 : 0.6} />;
  });
  const coils = Array.from({ length: 10 }, (_, i) => {
    const a = rad(i * 36 - 90);
    return <Line key={i} x1={50 + 11 * Math.cos(a)} y1={50 + 11 * Math.sin(a)} x2={50 + 18 * Math.cos(a)} y2={50 + 18 * Math.sin(a)} stroke={color} strokeWidth={3} />;
  });
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {ticks}
      {[0, 120, 240].map((s) => <Path key={s} d={arcPath(50, 50, 36, s + 8 - 90, s + 104 - 90)} stroke={color} strokeWidth={6} fill="none" />)}
      <Circle cx={50} cy={50} r={29} stroke={color} strokeWidth={1} fill="none" opacity={0.7} />
      <Circle cx={50} cy={50} r={20} stroke={color} strokeWidth={3.5} fill="none" />
      {coils}
      <Circle cx={50} cy={50} r={8} fill="#E4FBFF" />
    </Svg>
  );
}
