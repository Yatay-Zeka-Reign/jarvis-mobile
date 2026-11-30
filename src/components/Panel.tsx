import React from 'react';
import { Text, View, ViewStyle } from 'react-native';
import { C } from '../theme';

export function Panel({ title, children, style, accent = C.line }: { title?: string; children: React.ReactNode; style?: ViewStyle; accent?: string }) {
  return (
    <View style={[{ backgroundColor: C.panel, borderColor: accent, borderWidth: 1, borderRadius: 14, padding: 10 }, style]}>
      {title ? <Text style={{ color: C.orange, fontSize: 10, letterSpacing: 2, fontWeight: '800', marginBottom: 6 }}>{title}</Text> : null}
      {children}
    </View>
  );
}
