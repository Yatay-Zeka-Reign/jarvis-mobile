import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { C } from '../theme';

export function HudBackground() {
  const { width, height } = useWindowDimensions();
  const y = useSharedValue(0);
  useEffect(() => { y.value = withRepeat(withTiming(height, { duration: 7000, easing: Easing.linear }), -1); }, [height]);
  const scan = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  const step = 34;
  const v = Array.from({ length: Math.ceil(width / step) + 1 }, (_, i) => i * step);
  const h = Array.from({ length: Math.ceil(height / step) + 1 }, (_, i) => i * step);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="top" cx="50%" cy="38%" rx="70%" ry="45%">
            <Stop offset="0" stopColor={C.cyan} stopOpacity="0.16" />
            <Stop offset="1" stopColor={C.cyan} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#top)" />
        {v.map((x) => <Line key={'v' + x} x1={x} y1={0} x2={x} y2={height} stroke={C.cyan} strokeOpacity={0.045} strokeWidth={1} />)}
        {h.map((yy) => <Line key={'h' + yy} x1={0} y1={yy} x2={width} y2={yy} stroke={C.cyan} strokeOpacity={0.045} strokeWidth={1} />)}
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: 2, backgroundColor: C.cyan, opacity: 0.07 }, scan]} />
    </View>
  );
}
