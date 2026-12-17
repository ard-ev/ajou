import { Accelerometer } from 'expo-sensors';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Platform, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { Pressable } from '@/components/pressable';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

/**
 * Device tilt as two shared values in -1..1.
 * Phone: accelerometer, relative to a slowly re-centring baseline (so any holding angle is "flat").
 * Web preview: mouse position over the window, so the 3D effect can be tried in the browser.
 */
type Tilt = { x: SharedValue<number>; y: SharedValue<number> };
const TiltContext = createContext<Tilt | null>(null);

const SPRING = { damping: 18, stiffness: 110, mass: 0.6 };
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function TiltProvider({ children }: { children: ReactNode }) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return;
      const onMove = (e: PointerEvent) => {
        x.value = withSpring(clamp((e.clientX / window.innerWidth) * 2 - 1), SPRING);
        y.value = withSpring(clamp((e.clientY / window.innerHeight) * 2 - 1), SPRING);
      };
      window.addEventListener('pointermove', onMove);
      return () => window.removeEventListener('pointermove', onMove);
    }
    const base = { x: 0, y: 0, ready: false };
    Accelerometer.setUpdateInterval(60);
    const sub = Accelerometer.addListener((a) => {
      if (!base.ready) Object.assign(base, { x: a.x, y: a.y, ready: true });
      // drift the baseline towards the current pose so the effect re-centres within a few seconds
      base.x += (a.x - base.x) * 0.02;
      base.y += (a.y - base.y) * 0.02;
      const sign = Platform.OS === 'android' ? -1 : 1;
      x.value = withSpring(clamp(sign * (a.x - base.x) * 3.5), SPRING);
      y.value = withSpring(clamp(-sign * (a.y - base.y) * 3.5), SPRING);
    });
    return () => sub.remove();
  }, [reduce, x, y]);

  return <TiltContext.Provider value={{ x, y }}>{children}</TiltContext.Provider>;
}

function useTilt(): Tilt {
  const t = useContext(TiltContext);
  if (!t) throw new Error('TiltProvider missing');
  return t;
}

/** A card that leans towards the tilt in 3D. `max` is the rotation in degrees. */
export function TiltView({ children, style, max = 7 }: { children: ReactNode; style?: StyleProp<ViewStyle>; max?: number }) {
  const { x, y } = useTilt();
  const anim = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateX: `${-y.value * max}deg` }, { rotateY: `${x.value * max}deg` }],
  }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

/** Moves its content against the tilt: deeper layers (`depth` in px) move more. */
export function Parallax({ children, depth = 12, style }: { children: ReactNode; depth?: number; style?: StyleProp<ViewStyle> }) {
  const { x, y } = useTilt();
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: -x.value * depth }, { translateY: -y.value * depth }] }));
  return (
    <Animated.View pointerEvents="box-none" style={[style, anim]}>
      {children}
    </Animated.View>
  );
}

/** Light reflection that slides across a glass surface with the tilt. */
export function useSheenStyle(width = 240) {
  const { x, y } = useTilt();
  return useAnimatedStyle(() => ({
    transform: [{ translateX: x.value * width * 0.35 }, { translateY: y.value * 30 }, { rotate: '-18deg' }],
  }));
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Pressable that squishes with a spring when touched. */
export function Squish({
  style,
  children,
  scaleTo = 0.95,
  ...rest
}: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scaleTo?: number; children?: ReactNode }) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        s.set(withSpring(scaleTo, { damping: 15, stiffness: 400 }));
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withSpring(1, { damping: 10, stiffness: 260 }));
        rest.onPressOut?.(e);
      }}
      style={[style, anim]}>
      {children}
    </AnimatedPressable>
  );
}
