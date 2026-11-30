import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { C } from '../theme';

export function Gauge({ label, value, color = C.cyan, size = 66 }: { label: string; value: number; color?: string; size?: number }) {
  const sw = 5, r = (size - sw) / 2, circ = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  const c = v > 0.85 ? C.red : v > 0.65 ? C.orange : color;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(25,227,255,0.15)" strokeWidth={sw} fill="none" />
          <Circle
            cx={size / 2} cy={size / 2} r={r} stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round"
            strokeDasharray={`${circ * v} ${circ}`} rotation={-90} origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>
        <Text style={{ color: C.text, fontSize: 13, fontWeight: '700' }}>{Math.round(v * 100)}%</Text>
      </View>
      <Text style={{ color: C.sub, fontSize: 10, letterSpacing: 2, marginTop: 4, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}
