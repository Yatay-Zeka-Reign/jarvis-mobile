export const C = {
  bg: '#01050D', panel: 'rgba(6,18,44,0.72)', line: 'rgba(59,155,255,0.45)',
  cyan: '#3B9BFF',      // ana mavi (eski ad korunuyor)
  ice: '#BEE0FF', cyanDim: '#123C7A', aqua: '#38E0FF',
  orange: '#FFB020', red: '#FF4D5E', green: '#37E6A0',
  text: '#D6E8FF', sub: '#6C8FBF', mono: 'monospace' as const,
};
export const glow = (color: string, r = 10) => ({ textShadowColor: color, textShadowRadius: r, textShadowOffset: { width: 0, height: 0 } });
