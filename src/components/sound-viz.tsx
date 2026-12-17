import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useLive } from '@/lib/live';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

/** Sine path over `width`, `cycles` periods, centred vertically. */
function sinePath(width: number, height: number, cycles: number, amp: number) {
  const steps = Math.max(60, Math.round(cycles * 24));
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * width;
    const y = height / 2 + Math.sin((i / steps) * cycles * Math.PI * 2) * amp;
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/**
 * Flowing wave that visualises a beat frequency: more Hz → denser wave and faster flow.
 * Three layered waves at different speeds give depth.
 */
export function LiveWave({
  hz,
  color,
  height = 70,
  width = 320,
}: {
  hz: number;
  color: string;
  height?: number;
  width?: number;
}) {
  const reduce = useReducedMotion();
  // log scale: 0.5 Hz → ~1.5 cycles, 100 Hz → ~9 cycles across the view
  const cycles = Math.round(1.5 + (Math.log10(Math.max(0.5, hz)) + 0.3) * 3.2);
  const period = width / cycles;
  const speed = Math.max(900, 5200 - Math.log10(Math.max(0.5, hz)) * 1800);
  return (
    <View
      style={{ height, width: '100%', overflow: 'hidden' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <WaveLayer
        width={width}
        height={height}
        cycles={cycles}
        period={period}
        duration={speed * 1.6}
        amp={height * 0.18}
        color={color}
        opacity={0.3}
        reduce={reduce}
        reverse
      />
      <WaveLayer
        width={width}
        height={height}
        cycles={cycles}
        period={period}
        duration={speed * 1.2}
        amp={height * 0.28}
        color={color}
        opacity={0.55}
        reduce={reduce}
      />
      <WaveLayer
        width={width}
        height={height}
        cycles={cycles}
        period={period}
        duration={speed}
        amp={height * 0.38}
        color={color}
        opacity={1}
        reduce={reduce}
        glow
      />
    </View>
  );
}

function WaveLayer({
  width,
  height,
  cycles,
  period,
  duration,
  amp,
  color,
  opacity,
  reduce,
  reverse,
  glow,
}: {
  width: number;
  height: number;
  cycles: number;
  period: number;
  duration: number;
  amp: number;
  color: string;
  opacity: number;
  reduce: boolean;
  reverse?: boolean;
  glow?: boolean;
}) {
  const live = useLive();
  const x = useSharedValue(0);
  const breathe = useSharedValue(1);
  const full = width + period * 2;
  const d = useMemo(() => sinePath(full, height, (cycles * full) / width, amp), [full, height, cycles, width, amp]);

  useEffect(() => {
    cancelAnimation(x);
    cancelAnimation(breathe);
    if (reduce || !live) return;
    x.value = 0;
    x.value = withRepeat(withTiming(reverse ? period : -period, { duration, easing: Easing.linear }), -1, false);
    breathe.value = withRepeat(withTiming(0.7, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduce, live, period, duration, reverse, x, breathe]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - period }, { scaleY: breathe.value }] }));
  const gid = `w${Math.round(period)}${opacity}`.replace('.', '');
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { width: full, opacity }, style]}>
      <Svg width={full} height={height}>
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="0.25" stopColor={color} stopOpacity={1} />
            <Stop offset="0.75" stopColor={color} stopOpacity={1} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {glow && <Path d={d} stroke={color} strokeOpacity={0.25} strokeWidth={8} fill="none" />}
        <Path d={d} stroke={`url(#${gid})`} strokeWidth={glow ? 2.5 : 1.5} fill="none" strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** Ring that pulses outward around a dot, roughly at the program's rhythm. */
export function PulseRing({
  color,
  size = 40,
  hz = 6,
  active = true,
}: {
  color: string;
  size?: number;
  hz?: number;
  active?: boolean;
}) {
  const reduce = useReducedMotion();
  const live = useLive();
  const p = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(p);
    p.value = 0;
    if (reduce || !live || !active) return;
    const dur = Math.min(2600, Math.max(900, 2600 - Math.log10(Math.max(0.5, hz)) * 900));
    p.value = withRepeat(
      withSequence(withTiming(1, { duration: dur, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 0 })),
      -1,
    );
  }, [reduce, live, active, hz, p]);
  const style = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - p.value), transform: [{ scale: 1 + p.value * 0.7 }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderColor: color,
        },
        style,
      ]}
    />
  );
}

/** Small equaliser that bounces while something is playing. */
export function EqBars({ color, playing }: { color: string; playing: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 16 }}>
      {[0, 1, 2, 3].map((i) => (
        <EqBar key={i} i={i} color={color} playing={playing} />
      ))}
    </View>
  );
}

function EqBar({ i, color, playing }: { i: number; color: string; playing: boolean }) {
  const reduce = useReducedMotion();
  const live = useLive();
  const h = useSharedValue(0.35);
  useEffect(() => {
    cancelAnimation(h);
    if (reduce || !live || !playing) {
      h.value = withTiming(0.35);
      return;
    }
    const dur = 320 + i * 90;
    h.value = withDelay(
      i * 80,
      withRepeat(withSequence(withTiming(1, { duration: dur }), withTiming(0.25, { duration: dur })), -1),
    );
  }, [reduce, live, playing, i, h]);
  const style = useAnimatedStyle(() => ({ height: 16 * h.value }));
  return <Animated.View style={[{ width: 3, borderRadius: 2, backgroundColor: color }, style]} />;
}
