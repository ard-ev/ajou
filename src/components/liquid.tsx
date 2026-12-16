import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useSheenStyle } from '@/lib/motion';

const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable();

/**
 * Glass surface.
 * - iOS 26+: Apple's native Liquid Glass (refraction, interactive highlight).
 * - older iOS: system blur material.
 * - web: CSS backdrop blur.
 * - Android: translucent layer (real blur would need a blur target per screen).
 * Every variant gets a rim light and a tilt-driven sheen, so it reads as a 3D pane.
 */
export function LiquidSurface({
  children,
  style,
  tint,
  interactive,
  intensity = 40,
  sheen = true,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  tint?: string;
  interactive?: boolean;
  intensity?: number;
  sheen?: boolean;
}) {
  const flat = StyleSheet.flatten(style) ?? {};
  const radius = (flat.borderRadius as number | undefined) ?? 24;
  const layers = (
    <>
      {sheen && <Sheen radius={radius} />}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: radius }]} />
    </>
  );

  if (liquid) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme="dark" tintColor={tint} isInteractive={interactive} style={[styles.base, style]}>
        {children}
      </GlassView>
    );
  }
  if (Platform.OS === 'ios') {
    return (
      <View style={[styles.base, style]}>
        <BlurView
          tint="systemUltraThinMaterialDark"
          intensity={intensity * 2}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
        {tint && <View style={[StyleSheet.absoluteFill, { backgroundColor: tint, opacity: 0.25 }]} />}
        {layers}
        {children}
      </View>
    );
  }
  const webBlur = Platform.OS === 'web' ? ({ backdropFilter: `blur(${Math.round(intensity / 2)}px) saturate(170%)` } as ViewStyle) : null;
  return (
    <View style={[styles.base, styles.fallback, webBlur, tint ? { backgroundColor: tint } : null, style]}>
      {layers}
      {children}
    </View>
  );
}

function Sheen({ radius }: { radius: number }) {
  const anim = useSheenStyle();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      <LinearGradient
        colors={['rgba(255,255,255,0.13)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[styles.sheen, anim]}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
  fallback: { backgroundColor: 'rgba(30,26,48,0.55)' },
  rim: {
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.28)',
    borderLeftColor: 'rgba(255,255,255,0.14)',
    borderRightColor: 'rgba(255,255,255,0.06)',
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  sheen: { position: 'absolute', top: -60, bottom: -60, left: '20%', width: 90 },
});
