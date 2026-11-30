import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { C } from '../theme';
import { CoreState, stateColor } from './EnergyCore';
import { Icon } from './Icon';
import { arcPath } from './Logo';

function SideBtn({ icon, onPress, active, color }: { icon: 'keyboard' | 'speaker' | 'speakerOff'; onPress: () => void; active?: boolean; color: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: active ? color : C.line, backgroundColor: 'rgba(6,18,44,0.8)', alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={22} color={active ? color : C.sub} />
    </Pressable>
  );
}

export function MicDock({ state, level, onMic, onKeyboard, onVoice, voiceOn, kbOn, width }: {
  state: CoreState; level: SharedValue<number>; onMic: () => void; onKeyboard: () => void; onVoice: () => void; voiceOn: boolean; kbOn: boolean; width: number;
}) {
  const color = stateColor(state);
  const mode = useSharedValue(0), pulse = useSharedValue(0), spin = useSharedValue(0);
  useEffect(() => {
    mode.value = state === 'listening' ? 1 : 0;
    if (state === 'speaking' || state === 'thinking') pulse.value = withRepeat(withTiming(1, { duration: 600, easing: Easing.inOut(Easing.quad) }), -1, true);
    else pulse.value = withTiming(0, { duration: 250 });
  }, [state]);
  useEffect(() => { spin.value = withRepeat(withTiming(360, { duration: 16000, easing: Easing.linear }), -1); }, []);
  const drive = useDerivedValue(() => (mode.value ? level.value : pulse.value * 0.6));

  const plat = useAnimatedStyle(() => ({ opacity: 0.55 + drive.value * 0.45, transform: [{ scaleX: 1 + drive.value * 0.06 }] }));
  const ring = useAnimatedStyle(() => ({ opacity: 0.15 + drive.value * 0.6, transform: [{ scale: 1 + drive.value * 0.45 }] }));
  const arcs = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));

  const MIC = 88, ARC = 128;
  const pw = Math.min(width * 0.92, 380);

  return (
    <View style={{ width, height: 150, alignItems: 'center', justifyContent: 'flex-end' }}>
      {/* holografik platform */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 8 }, plat]}>
        <Svg width={pw} height={70} viewBox="0 0 380 70">
          {[170, 140, 112, 86, 62, 40].map((rx, i) => (
            <Ellipse key={rx} cx={190} cy={36} rx={rx} ry={rx * 0.16} stroke={color} strokeOpacity={0.25 + i * 0.1} strokeWidth={i === 5 ? 2.2 : 1.2} fill="none" />
          ))}
        </Svg>
      </Animated.View>
      {/* ışık huzmesi */}
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 40 }}>
        <Svg width={70} height={110}>
          <Defs>
            <LinearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor={color} stopOpacity="0.35" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x={8} y={0} width={54} height={110} fill="url(#beam)" />
        </Svg>
      </View>

      <View style={{ width, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Math.max(16, (width - 320) / 2), marginBottom: 18 }}>
        <SideBtn icon="keyboard" onPress={onKeyboard} active={kbOn} color={color} />
        <View style={{ width: ARC, height: ARC, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: MIC + 10, height: MIC + 10, borderRadius: 100, borderWidth: 2, borderColor: color }, ring]} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: ARC, height: ARC }, arcs]}>
            <Svg width={ARC} height={ARC} viewBox="0 0 100 100">
              <Path d={arcPath(50, 50, 47, 150, 210)} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" />
              <Path d={arcPath(50, 50, 47, -30, 30)} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" />
              <Path d={arcPath(50, 50, 47, 60, 120)} stroke={color} strokeOpacity={0.35} strokeWidth={1} fill="none" />
              <Path d={arcPath(50, 50, 47, 240, 300)} stroke={color} strokeOpacity={0.35} strokeWidth={1} fill="none" />
            </Svg>
          </Animated.View>
          <Pressable onPress={onMic} hitSlop={12} style={{ width: MIC, height: MIC, borderRadius: MIC / 2, borderWidth: 2, borderColor: color, backgroundColor: 'rgba(2,10,28,0.92)', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', width: MIC - 12, height: MIC - 12, borderRadius: MIC, borderWidth: 1, borderColor: color, opacity: 0.5 }} />
            <Icon name={state === 'idle' ? 'mic' : 'stop'} size={38} color={color} />
          </Pressable>
        </View>
        <SideBtn icon={voiceOn ? 'speaker' : 'speakerOff'} onPress={onVoice} active={voiceOn} color={color} />
      </View>
    </View>
  );
}
