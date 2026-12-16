import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

/** Soft radial colour glow, like the orbs in the design. */
export function Glow({ color, size, opacity = 0.55, style }: { color: string; size: number; opacity?: number; style?: StyleProp<ViewStyle> }) {
  const id = useId().replace(/:/g, '');
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** The glowing orb: orchid → violet → mint (or a custom tint). */
export function OrbFill({ size, tint = '#8B5CF6' }: { size: number; tint?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id={id} cx="32%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#FDF4FF" />
          <Stop offset="0.18" stopColor="#F0ABFC" />
          <Stop offset="0.48" stopColor={tint} />
          <Stop offset="0.78" stopColor="#3B2A7A" />
          <Stop offset="1" stopColor="#1B1433" />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}
