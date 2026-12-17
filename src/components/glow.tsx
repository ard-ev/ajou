import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useLive } from '@/lib/live';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

/** Soft radial colour glow, like the orbs in the design. */
export function Glow({
  color,
  size,
  opacity = 0.55,
  style,
}: {
  color: string;
  size: number;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}) {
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

/** Blend two #rrggbb colours, t = 0 → a, 1 → b. */
function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** The glowing orb, coloured from one tint: white-hot core → tint → deep shadow of the same hue. */
export function OrbFill({ size, tint = '#8B5CF6' }: { size: number; tint?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id={id} cx="32%" cy="30%" r="75%">
          <Stop offset="0" stopColor={mix('#FFFFFF', tint, 0.08)} />
          <Stop offset="0.18" stopColor={mix('#FFFFFF', tint, 0.5)} />
          <Stop offset="0.48" stopColor={tint} />
          <Stop offset="0.78" stopColor={mix(tint, '#07070C', 0.62)} />
          <Stop offset="1" stopColor={mix(tint, '#07070C', 0.85)} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * Glow that slowly drifts in a loose figure-eight and breathes in size,
 * so backgrounds and cards feel alive. Holds still with "reduce motion".
 */
export function DriftGlow({
  color,
  size,
  opacity = 0.55,
  style,
  range = 40,
  duration = 9000,
}: {
  color: string;
  size: number;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
  range?: number;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const live = useLive();
  const a = useSharedValue(0);
  const b = useSharedValue(0);
  useEffect(() => {
    if (reduce || !live) return;
    a.value = withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true);
    b.value = withRepeat(withTiming(1, { duration: duration * 1.37, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(a);
      cancelAnimation(b);
    };
  }, [reduce, live, duration, a, b]);
  const anim = useAnimatedStyle(() => ({
    transform: [
      { translateX: (a.value * 2 - 1) * range },
      { translateY: (b.value * 2 - 1) * range * 0.8 },
      { scale: 0.9 + a.value * b.value * 0.25 },
    ],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style, anim]}>
      <Glow color={color} size={size} opacity={opacity} style={{ top: 0, left: 0 }} />
    </Animated.View>
  );
}

/** Pink → violet → ember gradient that slowly flows sideways behind its content. */
export function FlowGradient({
  children,
  style,
  colors: c = ['#F472B6', '#A78BFA', '#FF7A3D', '#F472B6'],
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  colors?: string[];
}) {
  const reduce = useReducedMotion();
  const live = useLive();
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (reduce || !live || !w) return;
    x.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(x);
  }, [reduce, live, w, x]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: -x.value * w * 2 }] }));
  return (
    <View style={[{ overflow: 'hidden' }, style]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: Math.max(w, 1) * 3 }, anim]}>
        <LinearGradient
          colors={c as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.3 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      {children}
    </View>
  );
}
