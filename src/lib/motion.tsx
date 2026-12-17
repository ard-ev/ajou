import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Platform, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { Pressable } from '@/components/pressable';
import Animated, {
  SensorType,
  useAnimatedReaction,
  useAnimatedSensor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

/**
 * Device tilt as two shared values in -1..1.
 * Phone: gravity sensor read on the UI thread (no JS work per frame), relative to a slowly re-centring
 * baseline, so any holding angle counts as "flat".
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
  }, [reduce, x, y]);

  return (
    <TiltContext.Provider value={{ x, y }}>
      {Platform.OS !== 'web' && !reduce ? <SensorTilt x={x} y={y} /> : null}
      {children}
    </TiltContext.Provider>
  );
}

/** Feeds the tilt from the gravity sensor, entirely in worklets. */
function SensorTilt({ x, y }: Tilt) {
  const sensor = useAnimatedSensor(SensorType.GRAVITY, { interval: 33 });
  const base = useSharedValue({ x: 0, y: 0, ready: false });
  const sign = Platform.OS === 'android' ? -1 : 1;
  useAnimatedReaction(
    () => sensor.sensor.value,
    (g) => {
      const ax = g.x / 9.81;
      const ay = g.y / 9.81;
      const b = base.get().ready ? base.get() : { x: ax, y: ay, ready: true };
      // drift the baseline towards the current pose so the effect re-centres within a few seconds
      const nb = { x: b.x + (ax - b.x) * 0.02, y: b.y + (ay - b.y) * 0.02, ready: true };
      base.set(nb);
      x.set(withSpring(Math.max(-1, Math.min(1, sign * (ax - nb.x) * 3.5)), SPRING));
      y.set(withSpring(Math.max(-1, Math.min(1, -sign * (ay - nb.y) * 3.5)), SPRING));
    },
  );
  return null;
}

function useTilt(): Tilt {
  const t = useContext(TiltContext);
  if (!t) throw new Error('TiltProvider missing');
  return t;
}

/** A card that leans towards the tilt in 3D. `max` is the rotation in degrees. */
export function TiltView({
  children,
  style,
  max = 7,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  max?: number;
}) {
  const { x, y } = useTilt();
  const anim = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateX: `${-y.value * max}deg` }, { rotateY: `${x.value * max}deg` }],
  }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

/** Moves its content against the tilt: deeper layers (`depth` in px) move more. */
export function Parallax({
  children,
  depth = 12,
  style,
}: {
  children: ReactNode;
  depth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { x, y } = useTilt();
  const anim = useAnimatedStyle(() => ({
    transform: [{ translateX: -x.value * depth }, { translateY: -y.value * depth }],
  }));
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
  tilt,
  ...rest
}: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  /** 3D dip towards the finger. Off by default for floating (absolutely placed) buttons and menus: iOS cuts a
   * tilted layer against the dimmed backdrop under them. */
  tilt?: boolean;
  children?: ReactNode;
}) {
  const tilts = tilt ?? StyleSheet.flatten(style)?.position !== 'absolute';
  const s = useSharedValue(1);
  // the surface dips towards where the finger lands, like pressing into a soft pane
  const rx = useSharedValue(0);
  const ry = useSharedValue(0);
  const size = useSharedValue({ w: 1, h: 1 });
  const anim = useAnimatedStyle(() => ({
    transform: [{ perspective: 600 }, { scale: s.value }, { rotateX: `${rx.value}deg` }, { rotateY: `${ry.value}deg` }],
  }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onLayout={(e) => {
        size.set({ w: Math.max(1, e.nativeEvent.layout.width), h: Math.max(1, e.nativeEvent.layout.height) });
        rest.onLayout?.(e);
      }}
      onPressIn={(e) => {
        const { locationX, locationY } = e.nativeEvent;
        const { w, h } = tilts ? size.get() : { w: 0, h: 0 };
        // wide buttons tilt less sideways, so a long pill doesn't swing like a door
        const maxY = Math.min(10, (60 / w) * 10);
        if (w > 0 && h > 0) {
          rx.set(withSpring(clamp((0.5 - locationY / h) * 2) * -8, { damping: 15, stiffness: 400 }));
          ry.set(withSpring(clamp((locationX / w - 0.5) * 2) * maxY, { damping: 15, stiffness: 400 }));
        }
        s.set(withSpring(scaleTo, { damping: 15, stiffness: 400 }));
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withSpring(1, { damping: 10, stiffness: 260 }));
        rx.set(withSpring(0, { damping: 12, stiffness: 220 }));
        ry.set(withSpring(0, { damping: 12, stiffness: 220 }));
        rest.onPressOut?.(e);
      }}
      style={[style, anim]}>
      {children}
    </AnimatedPressable>
  );
}
