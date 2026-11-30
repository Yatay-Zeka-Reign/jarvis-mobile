import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { C, glow } from '../theme';

/** 270° ölçek yaylı, çentikli gösterge */
export function Gauge({ label, value, text, sub, color = C.cyan, size = 78 }: { label: string; value: number; text?: string; sub?: string; color?: string; size?: number }) {
  const v = Math.max(0, Math.min(1, value));
  const c = v > 0.88 ? C.red : v > 0.7 ? C.orange : color;
  const R = 36, circ = 2 * Math.PI * R, arc = circ * 0.75;
  const ticks = Array.from({ length: 28 }, (_, i) => {
    const a = ((135 + (i / 27) * 270) * Math.PI) / 180, on = i / 27 <= v;
    return <Line key={i} x1={50 + 42 * Math.cos(a)} y1={50 + 42 * Math.sin(a)} x2={50 + 46 * Math.cos(a)} y2={50 + 46 * Math.sin(a)} stroke={on ? c : C.cyanDim} strokeOpacity={on ? 1 : 0.5} strokeWidth={1.4} />;
  });
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          {ticks}
          <Circle cx={50} cy={50} r={R - 6} stroke={C.cyan} strokeOpacity={0.12} strokeWidth={1} fill="none" />
          <Circle cx={50} cy={50} r={R} stroke={C.cyan} strokeOpacity={0.14} strokeWidth={5} fill="none" strokeDasharray={`${arc} ${circ}`} rotation={135} origin="50, 50" />
          <Circle cx={50} cy={50} r={R} stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={`${Math.max(0.1, arc * v)} ${circ}`} rotation={135} origin="50, 50" />
        </Svg>
        <Text style={[{ color: C.text, fontFamily: C.mono, fontSize: 15, fontWeight: '800' }, glow(c, 8)]}>{text ?? `${Math.round(v * 100)}%`}</Text>
      </View>
      <Text style={{ color: C.cyan, fontFamily: C.mono, fontSize: 10, letterSpacing: 3, fontWeight: '800', marginTop: 2 }}>{label}</Text>
      {sub ? <Text style={{ color: C.sub, fontFamily: C.mono, fontSize: 9, marginTop: 1 }}>{sub}</Text> : null}
    </View>
  );
}
