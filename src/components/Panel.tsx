import React, { useState } from 'react';
import { LayoutChangeEvent, Text, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C } from '../theme';

/** Köşeleri kesik, köşelerinde parlak ayraçlar olan HUD paneli */
export function Panel({ title, children, style, accent = C.cyan, cut = 12, pad = 14 }: { title?: string; children: React.ReactNode; style?: ViewStyle; accent?: string; cut?: number; pad?: number }) {
  const [sz, setSz] = useState({ w: 0, h: 0 });
  const on = (e: LayoutChangeEvent) => setSz({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const { w, h } = sz, c = cut, L = 26;
  const body = `M${c} 0.5H${w - c}L${w - 0.5} ${c}V${h - c}L${w - c} ${h - 0.5}H${c}L0.5 ${h - c}V${c}Z`;
  return (
    <View style={style} onLayout={on}>
      {w > 0 && (
        <Svg width={w} height={h} style={{ position: 'absolute' }} pointerEvents="none">
          <Path d={body} fill={C.panel} stroke={accent} strokeOpacity={0.3} strokeWidth={1} />
          <Path d={`M${c} 0.5H${c + L}M0.5 ${c}V${c + L}M0.5 ${c}L${c} 0.5`} stroke={accent} strokeWidth={2} fill="none" />
          <Path d={`M${w - c} ${h - 0.5}H${w - c - L}M${w - 0.5} ${h - c}V${h - c - L}M${w - 0.5} ${h - c}L${w - c} ${h - 0.5}`} stroke={accent} strokeWidth={2} fill="none" />
        </Svg>
      )}
      <View style={{ padding: pad }}>
        {title ? <Text style={{ color: C.orange, fontFamily: C.mono, fontSize: 10, letterSpacing: 3, fontWeight: '800', marginBottom: 8 }}>▪ {title}</Text> : null}
        {children}
      </View>
    </View>
  );
}
