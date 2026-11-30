import React from 'react';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { kindOf } from '../services/weather';

const Cloud = ({ fill = '#7CB8FF', dx = 0, dy = 0 }: { fill?: string; dx?: number; dy?: number }) => (
  <G transform={`translate(${dx} ${dy})`}>
    <Circle cx={36} cy={52} r={16} fill={fill} />
    <Circle cx={54} cy={42} r={19} fill={fill} />
    <Circle cx={72} cy={54} r={14} fill={fill} />
    <Rect x={30} y={52} width={50} height={16} rx={8} fill={fill} />
  </G>
);

export function WeatherIcon({ code, isDay, size = 56 }: { code: number; isDay: boolean; size?: number }) {
  const k = kindOf(code);
  const sun = '#FFC24B';
  const sunRays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * 45 * Math.PI) / 180;
    return <Line key={i} x1={50 + 24 * Math.cos(a)} y1={50 + 24 * Math.sin(a)} x2={50 + 33 * Math.cos(a)} y2={50 + 33 * Math.sin(a)} stroke={sun} strokeWidth={4} strokeLinecap="round" />;
  });
  const Sun = <G>{sunRays}<Circle cx={50} cy={50} r={16} fill={sun} /></G>;
  const Moon = <Path d="M62 22a30 30 0 1 0 22 46A24 24 0 0 1 62 22z" fill="#CFE4FF" />;
  let body: React.ReactNode;
  if (k === 'clear') body = isDay ? Sun : Moon;
  else if (k === 'partly') body = <>{isDay ? <G transform="translate(-14 -14) scale(0.7)">{Sun}</G> : <G transform="translate(-22 -18) scale(0.75)">{Moon}</G>}<Cloud dx={4} dy={8} /></>;
  else if (k === 'cloud') body = <Cloud dy={4} />;
  else if (k === 'fog') body = <>{[40, 54, 68].map((y) => <Line key={y} x1={20} y1={y} x2={80} y2={y} stroke="#9CC4FF" strokeWidth={5} strokeLinecap="round" />)}</>;
  else if (k === 'rain') body = <><Cloud dy={-8} />{[34, 50, 66].map((x) => <Line key={x} x1={x} y1={70} x2={x - 6} y2={84} stroke="#4DA3FF" strokeWidth={4} strokeLinecap="round" />)}</>;
  else if (k === 'snow') body = <><Cloud dy={-8} />{[34, 52, 70].map((x) => <Circle key={x} cx={x} cy={80} r={3.5} fill="#EAF4FF" />)}</>;
  else body = <><Cloud fill="#6D8FC4" dy={-8} /><Path d="M54 62 42 80h10l-4 14 18-22H56l6-10z" fill="#FFD25A" /></>;
  return <Svg width={size} height={size} viewBox="0 0 100 100">{body}</Svg>;
}
