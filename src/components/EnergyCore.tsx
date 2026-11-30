import React, { useEffect, useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  Easing, SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import { C, glow } from '../theme';
import { arcPath } from './Logo';

export type CoreState = 'idle' | 'listening' | 'thinking' | 'speaking';
const rad = (d: number) => (d * Math.PI) / 180;
const noise = (i: number) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
export const stateColor = (s: CoreState) => (s === 'thinking' ? C.orange : s === 'listening' ? C.aqua : s === 'speaking' ? '#7CC4FF' : C.cyan);

function Spin({ size, ms, reverse, drive, gain = 0, children }: { size: number; ms: number; reverse?: boolean; drive: SharedValue<number>; gain?: number; children: React.ReactNode }) {
  const rot = useSharedValue(0);
  useEffect(() => {
    rot.value = 0;
    rot.value = withRepeat(withTiming(reverse ? -360 : 360, { duration: ms, easing: Easing.linear }), -1);
  }, [ms, reverse]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }, { scale: 1 + drive.value * gain }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, st]}>{children}</Animated.View>;
}

/** Dönen "dünya": ışık noktaları kürenin içinden yatay kayar */
function Globe({ d, color, drive }: { d: number; color: string; drive: SharedValue<number> }) {
  const T = d * 1.7;
  const x = useSharedValue(0);
  useEffect(() => { x.value = withRepeat(withTiming(-T, { duration: 70000, easing: Easing.linear }), -1); }, [T]);
  const layer = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const dots = useMemo(() => {
    const out: { x: number; y: number; r: number; o: number }[] = [];
    for (let i = 0; i < 260; i++) {
      const px = noise(i * 2 + 1) * T, py = noise(i * 2 + 2) * d;
      if (noise(Math.floor(px / 22) * 7 + Math.floor(py / 22) * 13) < 0.5) continue; // "kıtalar"
      out.push({ x: px, y: py, r: 0.7 + noise(i + 99) * 1.4, o: 0.35 + noise(i + 5) * 0.6 });
    }
    return out;
  }, [T, d]);
  const shade = useAnimatedStyle(() => ({ opacity: 0.85 + drive.value * 0.15 }));

  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: d, height: d, borderRadius: d / 2, overflow: 'hidden' }, shade]}>
      <Svg width={d} height={d} style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id="gb" cx="38%" cy="34%" r="75%">
            <Stop offset="0" stopColor="#2B6FE0" stopOpacity="1" />
            <Stop offset="0.55" stopColor="#0A2A66" stopOpacity="1" />
            <Stop offset="1" stopColor="#020816" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Rect width={d} height={d} fill="url(#gb)" />
      </Svg>
      <Animated.View style={[{ position: 'absolute', width: T * 2, height: d }, layer]}>
        <Svg width={T * 2} height={d}>
          {[0, T].map((off) => dots.map((p, i) => <Circle key={off + '-' + i} cx={p.x + off} cy={p.y} r={p.r} fill="#8CC8FF" opacity={p.o} />))}
        </Svg>
      </Animated.View>
      <Svg width={d} height={d} style={{ position: 'absolute' }}>
        {[-55, -28, 0, 28, 55].map((lat) => {
          const yy = d / 2 + (d / 2) * Math.sin(rad(lat)), hw = (d / 2) * Math.cos(rad(lat));
          return <Ellipse key={lat} cx={d / 2} cy={yy} rx={hw} ry={hw * 0.14} stroke="#8CC8FF" strokeOpacity={0.22} strokeWidth={0.8} fill="none" />;
        })}
        <Defs>
          <RadialGradient id="gv" cx="50%" cy="50%" r="50%">
            <Stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.65" />
          </RadialGradient>
        </Defs>
        <Rect width={d} height={d} fill="url(#gv)" />
        <Circle cx={d / 2} cy={d / 2} r={d / 2 - 1.5} stroke={color} strokeWidth={2.2} fill="none" />
      </Svg>
    </Animated.View>
  );
}

export function EnergyCore({ level, state, size = 300 }: { level: SharedValue<number>; state: CoreState; size?: number }) {
  const color = stateColor(state);
  const k = state === 'thinking' ? 0.4 : state === 'idle' ? 1.4 : 0.8; // küçük = hızlı

  const mode = useSharedValue(0);
  const pulse = useSharedValue(0);
  useEffect(() => {
    mode.value = state === 'listening' ? 1 : 0;
    if (state === 'speaking' || state === 'thinking') {
      pulse.value = withRepeat(withTiming(1, { duration: state === 'speaking' ? 360 : 650, easing: Easing.inOut(Easing.quad) }), -1, true);
    } else pulse.value = withTiming(0, { duration: 250 });
  }, [state]);
  const drive = useDerivedValue(() => (mode.value ? level.value : pulse.value * 0.65));

  const aura = useAnimatedStyle(() => ({ transform: [{ scale: 0.85 + drive.value * 0.3 }], opacity: 0.4 + drive.value * 0.6 }));
  const box = { width: size, height: size };
  const vb = '0 0 100 100';
  const gd = size * 0.44;

  return (
    <View style={[box, { alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', ...box }, aura]}>
        <Svg width={size} height={size} viewBox={vb}>
          <Defs>
            <RadialGradient id="au" cx="50%" cy="50%" r="50%">
              <Stop offset="0.3" stopColor={color} stopOpacity="0.5" />
              <Stop offset="0.7" stopColor={color} stopOpacity="0.1" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width={100} height={100} fill="url(#au)" />
        </Svg>
      </Animated.View>

      {/* dış çentik halkası */}
      <Spin size={size} ms={80000 * k} drive={drive}>
        <Svg width={size} height={size} viewBox={vb}>
          <Circle cx={50} cy={50} r={48.8} stroke={color} strokeOpacity={0.45} strokeWidth={0.35} fill="none" />
          {Array.from({ length: 72 }, (_, i) => {
            const a = rad(i * 5 - 90), long = i % 6 === 0, r1 = long ? 44.5 : 46.3, r2 = 48.2;
            return <Line key={i} x1={50 + r1 * Math.cos(a)} y1={50 + r1 * Math.sin(a)} x2={50 + r2 * Math.cos(a)} y2={50 + r2 * Math.sin(a)} stroke={color} strokeWidth={long ? 0.8 : 0.45} strokeOpacity={long ? 1 : 0.55} />;
          })}
        </Svg>
      </Spin>

      {/* kalın yaylar (farklı uzunluk) */}
      <Spin size={size} ms={34000 * k} reverse drive={drive} gain={0.04}>
        <Svg width={size} height={size} viewBox={vb}>
          <Path d={arcPath(50, 50, 40, -100, -35)} stroke={color} strokeWidth={2.6} fill="none" />
          <Path d={arcPath(50, 50, 40, 20, 70)} stroke={color} strokeOpacity={0.75} strokeWidth={2.6} fill="none" />
          <Path d={arcPath(50, 50, 40, 100, 215)} stroke={color} strokeWidth={2.6} fill="none" />
          <Path d={arcPath(50, 50, 36, 215, 330)} stroke={C.ice} strokeOpacity={0.65} strokeWidth={0.8} fill="none" />
        </Svg>
      </Spin>

      {/* ses çubukları: ses seviyesiyle büyür */}
      <Spin size={size} ms={120000 * k} drive={drive} gain={0.2}>
        <Svg width={size} height={size} viewBox={vb}>
          {Array.from({ length: 72 }, (_, i) => {
            const a = rad(i * 5 - 90), len = 1 + noise(i) * 4.2, r1 = 31;
            return <Line key={i} x1={50 + r1 * Math.cos(a)} y1={50 + r1 * Math.sin(a)} x2={50 + (r1 + len) * Math.cos(a)} y2={50 + (r1 + len) * Math.sin(a)} stroke={color} strokeWidth={0.8} strokeLinecap="round" />;
          })}
        </Svg>
      </Spin>

      <Spin size={size} ms={22000 * k} drive={drive} gain={0.06}>
        <Svg width={size} height={size} viewBox={vb}>
          <Circle cx={50} cy={50} r={28.5} stroke={color} strokeWidth={0.8} fill="none" strokeDasharray="2 1.5" />
          <Circle cx={50} cy={50} r={26} stroke={C.cyanDim} strokeWidth={0.5} fill="none" />
        </Svg>
      </Spin>

      <Globe d={gd} color={color} drive={drive} />

      {/* eğik yörünge halkası */}
      <Spin size={size} ms={48000 * k} reverse drive={drive} gain={0.03}>
        <Svg width={size} height={size} viewBox={vb}>
          <G rotation={-18} origin="50, 50">
            <Ellipse cx={50} cy={50} rx={46} ry={15} stroke={C.ice} strokeWidth={0.9} fill="none" />
            <Ellipse cx={50} cy={50} rx={44} ry={13.6} stroke={color} strokeOpacity={0.6} strokeWidth={0.4} fill="none" />
            <Circle cx={96} cy={50} r={1.6} fill={C.ice} />
          </G>
        </Svg>
      </Spin>

      <Text style={[{ color: C.ice, fontSize: size * 0.1, fontWeight: '700', fontStyle: 'italic', letterSpacing: size * 0.012 }, glow(color, 14)]}>JARVIS</Text>
    </View>
  );
}
