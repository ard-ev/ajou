import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius } from '@/theme/tokens';

import { usePlayer } from '@/audio/player';
import { Squish } from '@/lib/motion';

import { DriftGlow, FlowGradient } from './glow';
import { LiquidSurface } from './liquid';

// ---- text ------------------------------------------------------------------

type Variant = 'display' | 'displayItalic' | 'title' | 'body' | 'label' | 'small' | 'eyebrow' | 'number';

const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.display, fontSize: 40, lineHeight: 42, color: colors.text, letterSpacing: -0.5 },
  displayItalic: { fontFamily: fonts.displayItalic, fontSize: 40, lineHeight: 42, color: colors.violetSoft },
  title: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.text },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSoft },
  eyebrow: { fontFamily: fonts.medium, fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', color: colors.textSoft },
  number: { fontFamily: fonts.bold, fontSize: 28, color: colors.text, letterSpacing: -0.5 },
};

export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  return <Text {...rest} style={[variants[v], style]} />;
}

// ---- layout ----------------------------------------------------------------

/** Dark screen with the soft colour glows from the design. */
export function Screen({
  children,
  scroll = true,
  glow = 'violet',
  padBottom = 32,
}: {
  children: ReactNode;
  scroll?: boolean;
  glow?: 'violet' | 'pink' | 'mint' | 'ember';
  padBottom?: number;
}) {
  const insets = useSafeAreaInsets();
  const { program } = usePlayer();
  // clear the floating tab bar (68 + its offset) and the mini player above it while a session runs
  const tabClearance = Math.max(insets.bottom, 12) + 8 + 68 + (program ? 64 : 0);
  const glowColor = { violet: colors.violetDeep, pink: colors.pink, mint: colors.mint, ember: colors.ember }[glow];
  const body = (
    <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: tabClearance + padBottom }}>{children}</View>
  );
  return (
    <View style={styles.screen}>
      <DriftGlow color={glowColor} size={460} range={60} duration={11000} style={{ top: -190, right: -170 }} />
      <DriftGlow color={colors.ember} size={360} opacity={0.22} range={70} duration={14000} style={{ top: 240, left: -180 }} />
      <DriftGlow color={colors.mint} size={300} opacity={0.12} range={80} duration={17000} style={{ top: 560, right: -140 }} />
      {scroll ? (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {body}
        </ScrollView>
      ) : (
        body
      )}
    </View>
  );
}

export function Glass({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <LiquidSurface style={[styles.glass, style]}>{children}</LiquidSurface>;
}

export function Row({ children, style, gap = 10 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function SectionHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 22, marginBottom: 10 }}>
      <T v="title">{title}</T>
      {right}
    </Row>
  );
}

// ---- controls --------------------------------------------------------------

export function IconButton({
  children,
  size = 44,
  style,
  ...rest
}: PressableProps & { children: ReactNode; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      hitSlop={6}
      accessibilityRole="button"
      {...rest}
      style={({ pressed }) => [styles.iconBtn, { width: size, height: size, borderRadius: size / 2, opacity: pressed ? 0.7 : 1 }, style]}>
      {children}
    </Pressable>
  );
}

export function PillButton({
  label,
  onPress,
  tone = 'light',
  icon,
  style,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  tone?: 'light' | 'gradient' | 'glass';
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const content = (
    <Row gap={10} style={{ justifyContent: 'center' }}>
      {icon}
      <T v="label" style={{ color: tone === 'glass' ? colors.text : colors.ink, fontSize: 16, fontFamily: fonts.bold }}>
        {label}
      </T>
    </Row>
  );
  return (
    <Squish
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={[{ opacity: disabled ? 0.4 : 1 }, style]}>
      {tone === 'gradient' ? (
        <FlowGradient style={styles.pill}>{content}</FlowGradient>
      ) : tone === 'glass' ? (
        <LiquidSurface interactive style={styles.pill}>
          {content}
        </LiquidSurface>
      ) : (
        <View style={[styles.pill, { backgroundColor: colors.text }]}>{content}</View>
      )}
    </Squish>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color = colors.pink,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? { backgroundColor: hexA(color, 0.22), borderColor: color } : null]}>
      <T v="small" style={{ color: colors.text, fontFamily: fonts.medium }}>
        {label}
      </T>
    </Pressable>
  );
}

export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segmentItem, on && { backgroundColor: colors.text }]}>
            <T v="small" style={{ color: on ? colors.ink : colors.textSoft, fontFamily: fonts.semibold }}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Five-step scale (energy, sleep, stress). */
export function DotScale({
  label,
  value,
  onChange,
  color,
}: {
  label: string;
  value: number | null;
  onChange: (v: number) => void;
  color: string;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="label" style={{ fontSize: 15 }}>
          {label}
        </T>
        <T v="small" style={{ color: value != null ? color : colors.textMuted }}>
          {value != null ? `${value}/5` : '–'}
        </T>
      </Row>
      <Row gap={8}>
        {[1, 2, 3, 4, 5].map((n) => {
          const on = value != null && n <= value;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${n}`}
              accessibilityState={{ selected: value === n }}
              onPress={() => onChange(n)}
              style={({ pressed }) => [
                styles.scaleStep,
                {
                  backgroundColor: on ? hexA(color, 0.28 + n * 0.12) : 'rgba(255,255,255,0.06)',
                  borderColor: value === n ? color : on ? hexA(color, 0.5) : colors.border,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}>
              <T v="label" style={{ color: on ? colors.text : colors.textMuted }}>
                {n}
              </T>
            </Pressable>
          );
        })}
      </Row>
    </View>
  );
}

export function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const styles = StyleSheet.create({
  scaleStep: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundColor: colors.night },
  glass: { borderRadius: radius.md, padding: 16 },
  iconBtn: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { height: 54, borderRadius: 27, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  pillGlass: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: colors.border },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    justifyContent: 'center',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 22,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentItem: { flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
