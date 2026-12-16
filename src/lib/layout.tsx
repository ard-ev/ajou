import { Children, type ReactNode } from 'react';
import { Platform, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Size classes from the current window, so the layout follows the screen the app is on right now: a phone or a
 * foldable's cover screen is compact, an unfolded foldable (Galaxy Z Fold, Pixel Fold, a foldable iPhone) or a small
 * tablet is medium, a big tablet or a landscape unfold is expanded. Folding or unfolding changes the window, so the
 * layout switches live, without knowing the model name.
 */
export type SizeClass = 'compact' | 'medium' | 'expanded';

export const RAIL_WIDTH = 76;

export function useLayout() {
  const { width, height } = useWindowDimensions();
  // screens that are clearly wider than a normal phone: foldable iPhone (upright, but wide), unfolded Galaxy Fold,
  // landscape, tablets. The tab bar becomes a vertical rail on the right (where the status icons sit on those
  // devices), so the content keeps the full height. Normal phones (~0.46) and Fold cover screens keep the bottom bar.
  const rail = width >= 460 && width / height >= 0.6;
  const railSpace = rail ? RAIL_WIDTH + 24 : 0;
  // size classes go by the space left for content, so a rail never squeezes two columns into a narrow area
  const available = width - railSpace;
  const size: SizeClass = available >= 840 ? 'expanded' : available >= 600 ? 'medium' : 'compact';
  const wide = size !== 'compact';
  // cover screens of folds and flips are narrow and/or short
  const narrow = width < 360;
  const short = height < 700;
  const pad = narrow ? 14 : wide ? 32 : 20;
  const contentMax = size === 'expanded' ? 1080 : size === 'medium' ? 760 : available;
  const contentWidth = Math.min(available, contentMax) - pad * 2;
  return {
    width,
    height,
    size,
    wide,
    narrow,
    short,
    landscape: width > height,
    pad,
    contentMax,
    contentWidth,
    columns: size === 'expanded' ? 3 : size === 'medium' ? 2 : 1,
    rail,
    railSpace,
  };
}

/**
 * The web preview has no system status bar, so in development it draws one (see `PreviewStatusBar`) and reserves its
 * height like a real device would: 50 on a phone with a Dynamic Island, 28 on the wide iPhone Duo inner screen.
 */
export const PREVIEW_STATUS_BAR = Platform.OS === 'web' && __DEV__;

/**
 * Top inset for content. On the iPhone Duo (and other unfolded foldables) the status icons sit in the top right
 * corner, right where headers put their buttons, so wide layouts always keep at least a status bar's height free.
 */
export function useTopInset() {
  const insets = useSafeAreaInsets();
  const { rail } = useLayout();
  const min = PREVIEW_STATUS_BAR ? (rail ? 28 : 50) : rail ? 28 : 0;
  return Math.max(insets.top, min);
}

/** Lays children out in `columns` equal columns (one column = a plain list). */
export function Grid({
  children,
  columns,
  gap = 10,
  style,
}: {
  children: ReactNode;
  columns: number;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  if (columns <= 1) return <View style={[{ gap }, style]}>{children}</View>;
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', margin: -gap / 2 }, style]}>
      {Children.toArray(children).map((c, i) => (
        <View key={i} style={{ width: `${100 / columns}%`, padding: gap / 2 }}>
          {c}
        </View>
      ))}
    </View>
  );
}

/** Two columns side by side on wide screens, stacked on phones. */
export function Split({
  left,
  right,
  gap = 24,
  ratio = 1,
  stretch = false,
}: {
  left: ReactNode;
  right: ReactNode;
  gap?: number;
  ratio?: number;
  /** both columns as tall as the taller one */
  stretch?: boolean;
}) {
  const { wide } = useLayout();
  if (!wide)
    return (
      <>
        {left}
        {right}
      </>
    );
  return (
    <View style={{ flexDirection: 'row', gap, alignItems: stretch ? 'stretch' : 'flex-start' }}>
      <View style={{ flex: ratio, minWidth: 0 }}>{left}</View>
      <View style={{ flex: 1, minWidth: 0 }}>{right}</View>
    </View>
  );
}
