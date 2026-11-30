import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type IconName = 'mic' | 'stop' | 'keyboard' | 'speaker' | 'speakerOff' | 'image' | 'camera' | 'gear' | 'activity' | 'close' | 'send' | 'pin';

export function Icon({ name, size = 24, color = '#fff', fill = false }: { name: IconName; size?: number; color?: string; fill?: boolean }) {
  const p = { stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  let g: React.ReactNode = null;
  switch (name) {
    case 'mic': g = <><Rect x={9} y={2.5} width={6} height={12} rx={3} {...p} fill={fill ? color : 'none'} /><Path d="M5 11a7 7 0 0 0 14 0" {...p} /><Line x1={12} y1={18} x2={12} y2={21.5} {...p} /><Line x1={8.5} y1={21.5} x2={15.5} y2={21.5} {...p} /></>; break;
    case 'stop': g = <Rect x={6} y={6} width={12} height={12} rx={2} fill={color} stroke="none" />; break;
    case 'keyboard': g = <><Rect x={2} y={6} width={20} height={12} rx={2} {...p} /><Path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7.5 14h9" {...p} /></>; break;
    case 'speaker': g = <><Path d="M11 5 6 9H2v6h4l5 4V5z" {...p} /><Path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" {...p} /></>; break;
    case 'speakerOff': g = <><Path d="M11 5 6 9H2v6h4l5 4V5z" {...p} /><Line x1={22} y1={9} x2={16} y2={15} {...p} /><Line x1={16} y1={9} x2={22} y2={15} {...p} /></>; break;
    case 'image': g = <><Rect x={3} y={3} width={18} height={18} rx={2.5} {...p} /><Circle cx={8.5} cy={8.5} r={1.6} fill={color} /><Polyline points="21 15 16 10 5 21" {...p} /></>; break;
    case 'camera': g = <><Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" {...p} /><Circle cx={12} cy={13} r={4} {...p} /></>; break;
    case 'gear': g = <><Circle cx={12} cy={12} r={3.2} {...p} /><Circle cx={12} cy={12} r={7.6} stroke={color} strokeWidth={3.2} fill="none" strokeDasharray="2.6 2.2" /><Circle cx={12} cy={12} r={6} {...p} /></>; break;
    case 'activity': g = <Polyline points="22 12 18 12 15 21 9 3 6 12 2 12" {...p} />; break;
    case 'close': g = <><Line x1={5} y1={5} x2={19} y2={19} {...p} /><Line x1={19} y1={5} x2={5} y2={19} {...p} /></>; break;
    case 'send': g = <><Line x1={22} y1={2} x2={11} y2={13} {...p} /><Path d="M22 2 15 22l-4-9-9-4 20-7z" {...p} /></>; break;
    case 'pin': g = <><Path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" {...p} fill={color} /><Circle cx={12} cy={10} r={2.4} fill="#01050D" /></>; break;
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">{g}</Svg>;
}
