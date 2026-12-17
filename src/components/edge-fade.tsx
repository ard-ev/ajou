import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme/tokens';

/**
 * Soft edge over scrolling content: instead of a hard cut where content meets the status bar, the tab bar,
 * the session controls or the side of a carousel, it fades into the background.
 */
export function EdgeFade({
  side,
  size,
  color = colors.night,
  strength = 1,
  style,
}: {
  side: 'top' | 'bottom' | 'left' | 'right';
  size: number;
  color?: string;
  /** opacity at the very edge */
  strength?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const solid = withAlpha(color, strength);
  const clear = withAlpha(color, 0);
  const vertical = side === 'top' || side === 'bottom';
  const fromEdge = side === 'top' || side === 'left';
  return (
    <LinearGradient
      pointerEvents="none"
      colors={
        fromEdge ? [solid, withAlpha(color, strength * 0.9), clear] : [clear, withAlpha(color, strength * 0.9), solid]
      }
      locations={fromEdge ? [0, 0.5, 1] : [0, 0.5, 1]}
      start={vertical ? { x: 0, y: 0 } : { x: 0, y: 0 }}
      end={vertical ? { x: 0, y: 1 } : { x: 1, y: 0 }}
      style={[
        styles.base,
        vertical ? { height: size, left: 0, right: 0, [side]: 0 } : { width: size, top: 0, bottom: 0, [side]: 0 },
        style,
      ]}
    />
  );
}

function withAlpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}

const styles = StyleSheet.create({ base: { position: 'absolute', zIndex: 5 } });
