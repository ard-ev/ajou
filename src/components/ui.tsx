import { useState, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Pressable } from './pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from 'expo-router';

import { colors, fonts, radius } from '@/theme/tokens';

import { usePlayerLite } from '@/audio/player';
import { notifyChanged } from '@/db/repo';
import { useLayout, useTopInset } from '@/lib/layout';
import { Squish } from '@/lib/motion';
import { useSettings } from '@/lib/settings';

import { LiveContext } from '@/lib/live';

import { EdgeFade } from './edge-fade';
import { DriftGlow, FlowGradient } from './glow';
import { LiquidSurface } from './liquid';
import { PullRefreshScroll } from './pull-refresh';

// ---- text ------------------------------------------------------------------

type Variant = 'display' | 'displayItalic' | 'title' | 'body' | 'label' | 'small' | 'eyebrow' | 'number';

const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.display, fontSize: 40, lineHeight: 46, color: colors.text, letterSpacing: -0.5 },
  displayItalic: { fontFamily: fonts.displayItalic, fontSize: 40, lineHeight: 46, color: colors.violetSoft },
  title: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.text },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSoft },
  eyebrow: {
    fontFamily: fonts.medium,
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.textSoft,
  },
  number: { fontFamily: fonts.bold, fontSize: 28, color: colors.text, letterSpacing: -0.5 },
};

export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  // cover screens of foldables and flips (< 360 pt wide): headlines a size smaller so they don't wrap word by word
  const narrow = useWindowDimensions().width < 360;
  const shrink =
    narrow && (v === 'display' || v === 'displayItalic')
      ? styles.displayNarrow
      : narrow && v === 'number'
        ? styles.numberNarrow
        : null;
  // a larger fontSize on top of a variant's line height (body: 21) would clip the glyphs' tops on iOS
  const flat: TextStyle = StyleSheet.flatten([variants[v], shrink, style]) ?? {};
  const fix =
    flat.fontSize && typeof flat.lineHeight === 'number' && flat.lineHeight < flat.fontSize * 1.1
      ? { lineHeight: Math.round(flat.fontSize * 1.22) }
      : null;
  return <Text {...rest} style={[variants[v], shrink, style, fix]} />;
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
  const layout = useLayout();
  const top = useTopInset();
  const { program } = usePlayerLite();
  // clear the floating tab bar (68 + its offset) and the mini player above it while a session runs
  const tabClearance = layout.rail
    ? Math.max(insets.bottom, 12) + (program ? 72 : 0)
    : Math.max(insets.bottom, 12) + 8 + 68 + (program ? 64 : 0);
  const { reload } = useSettings();
  const focused = useIsFocused();
  // pull down to reload: re-read settings and data, then remount the page so everything starts fresh
  const [generation, setGeneration] = useState(0);
  const refresh = async () => {
    await reload();
    notifyChanged();
    setGeneration((g) => g + 1);
  };
  const glowColor = { violet: colors.violetDeep, pink: colors.pink, mint: colors.mint, ember: colors.ember }[glow];
  const body = (
    <View
      style={{
        paddingTop: top + 12,
        paddingLeft: layout.pad,
        // the rail floats over the content: text stays clear of it, but carousels can scroll on behind it
        paddingRight: layout.pad + layout.railSpace,
        paddingBottom: tabClearance + padBottom,
        width: '100%',
        maxWidth: layout.contentMax + layout.railSpace,
        alignSelf: 'center',
      }}>
      {children}
    </View>
  );
  return (
    <LiveContext.Provider value={focused}>
      <View style={styles.screen}>
        <DriftGlow color={glowColor} size={460} range={60} duration={11000} style={{ top: -190, right: -170 }} />
        <DriftGlow
          color={colors.ember}
          size={360}
          opacity={0.22}
          range={70}
          duration={14000}
          style={{ top: 240, left: -180 }}
        />
        <DriftGlow
          color={colors.mint}
          size={300}
          opacity={0.12}
          range={80}
          duration={17000}
          style={{ top: 560, right: -140 }}
        />
        {scroll ? (
          <>
            <PullRefreshScroll onRefresh={refresh} topOffset={top} reloadOnTabReselect={focused}>
              <View key={generation}>{body}</View>
            </PullRefreshScroll>
            {/* content scrolls softly out of view under the clock and behind the tab bar instead of being cut */}
            <EdgeFade side="top" size={top + 28} strength={1} />
            <EdgeFade
              side="bottom"
              size={layout.rail ? Math.max(insets.bottom, 12) + 24 : tabClearance + 12}
              strength={0.9}
            />
          </>
        ) : (
          body
        )}
      </View>
    </LiveContext.Provider>
  );
}

const HERO_GLOW = {
  violet: [colors.violetDeep, colors.mint],
  pink: [colors.pink, colors.violetDeep],
  mint: [colors.mint, colors.violetDeep],
  ember: [colors.ember, colors.pink],
} as const;

/**
 * Page title block. On a phone it is the plain headline from the design. On wide screens (iPhone Duo inner screen,
 * unfolded foldables, tablets) it becomes a glass hero across the full content width like the one on Home: a larger
 * headline, and `aside` (search, period switch …) moves up next to it instead of taking its own row below.
 */
export function PageHero({
  title,
  subtitle,
  aside,
  glow = 'violet',
}: {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  glow?: 'violet' | 'pink' | 'mint' | 'ember';
}) {
  const { wide, size } = useLayout();
  if (!wide)
    return (
      <View>
        <T v="display">{title}</T>
        {subtitle ? (
          <T v="small" style={{ marginTop: 6 }}>
            {subtitle}
          </T>
        ) : null}
        {aside ? <View style={{ marginTop: 16 }}>{aside}</View> : null}
      </View>
    );
  const big = size === 'expanded' ? 64 : 54;
  const [main, second] = HERO_GLOW[glow];
  return (
    <LiquidSurface style={styles.hero} tint="rgba(20,16,34,0.6)">
      <DriftGlow color={main} size={340} opacity={0.5} range={40} duration={12000} style={{ left: -90, top: -170 }} />
      <DriftGlow
        color={second}
        size={240}
        opacity={0.3}
        range={50}
        duration={10500}
        style={{ right: -50, bottom: -150 }}
      />
      <View style={[styles.heroInner, !aside && { minHeight: 120 }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T v="display" style={{ fontSize: big, lineHeight: Math.round(big * 1.14) }}>
            {title}
          </T>
          {subtitle ? (
            <T v="body" style={{ marginTop: 8, color: colors.textSoft }}>
              {subtitle}
            </T>
          ) : null}
        </View>
        {aside ? <View style={styles.heroAside}>{aside}</View> : null}
      </View>
    </LiquidSurface>
  );
}

export function Glass({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <LiquidSurface style={[styles.glass, style]}>{children}</LiquidSurface>;
}

export function Row({
  children,
  style,
  gap = 10,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
}) {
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
      style={({ pressed }) => [
        styles.iconBtn,
        { width: size, height: size, borderRadius: size / 2, opacity: pressed ? 0.7 : 1 },
        style,
      ]}>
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
    <Row gap={12}>
      <T v="small" style={{ width: 70 }}>
        {label}
      </T>
      <Row gap={6} style={{ flex: 1 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${n}`}
            accessibilityState={{ selected: value === n }}
            onPress={() => onChange(n)}
            hitSlop={{ top: 12, bottom: 12 }}
            style={({ pressed }) => ({
              flex: 1,
              height: 18,
              borderRadius: 9,
              backgroundColor: value != null && n <= value ? color : 'rgba(255,255,255,0.1)',
              opacity: pressed ? 0.7 : 1,
            })}
          />
        ))}
      </Row>
    </Row>
  );
}

export function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28 },
  heroInner: { flexDirection: 'row', alignItems: 'flex-end', gap: 28, padding: 28 },
  heroAside: { flex: 1, maxWidth: 440 },
  displayNarrow: { fontSize: 34, lineHeight: 40 },
  numberNarrow: { fontSize: 24 },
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
