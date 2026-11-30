import React, { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import { C } from '../theme';

export type CoreState = 'idle' | 'listening' | 'thinking' | 'speaking';

function Ring({ size, dash, width, color, ms, reverse, level, gain }: {
  size: number; dash: string; width: number; color: string; ms: number; reverse?: boolean;
  level: SharedValue<number>; gain: number;
}) {
  const rot = useSharedValue(0);
  useEffect(() => {
    rot.value = 0;
    rot.value = withRepeat(withTiming(reverse ? -360 : 360, { duration: ms, easing: Easing.linear }), -1);
  }, [ms, reverse]);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot.value}deg` }, { scale: 1 + level.value * gain }],
  }));
  const r = size / 2 - width;
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={width} strokeDasharray={dash} fill="none" strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

export function EnergyCore({ level, state, size = 250 }: { level: SharedValue<number>; state: CoreState; size?: number }) {
  const color = state === 'thinking' ? C.orange : state === 'listening' ? C.green : C.cyan;
  const speed = state === 'thinking' ? 0.45 : state === 'idle' ? 1.4 : 0.8; // küçük = hızlı
  const pulse = useSharedValue(0);

  // Konuşurken/düşünürken ses seviyesi yerine yapay nabız
  useEffect(() => {
    if (state === 'speaking' || state === 'thinking') {
      pulse.value = withRepeat(withTiming(1, { duration: state === 'speaking' ? 380 : 700, easing: Easing.inOut(Easing.quad) }), -1, true);
    } else { pulse.value = withTiming(0, { duration: 200 }); }
  }, [state]);

  const drive = useSharedValue(0);
  const glow = useAnimatedStyle(() => {
    const v = state === 'listening' ? level.value : pulse.value * 0.6;
    drive.value = v;
    return { transform: [{ scale: 0.55 + v * 0.35 }], opacity: 0.35 + v * 0.65 };
  });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Ring size={size} dash="2 10" width={2} color={color} ms={22000 * speed} level={drive} gain={0.06} />
      <Ring size={size * 0.86} dash="60 18 6 18" width={3} color={color} ms={14000 * speed} reverse level={drive} gain={0.09} />
      <Ring size={size * 0.72} dash="120 40" width={4} color={C.cyanDim} ms={9000 * speed} level={drive} gain={0.12} />
      <Ring size={size * 0.58} dash="14 14" width={2} color={color} ms={6000 * speed} reverse level={drive} gain={0.16} />
      <Animated.View
        style={[{
          position: 'absolute', width: size * 0.42, height: size * 0.42, borderRadius: size,
          backgroundColor: color, shadowColor: color, shadowOpacity: 1, shadowRadius: 30, elevation: 20,
        }, glow]}
      />
    </View>
  );
}
