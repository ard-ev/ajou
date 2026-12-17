import { Children, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

/**
 * Horizontal carousel: swipe on phones, snaps card by card.
 * Cards near an edge turn slightly away in 3D, shrink and fade to transparent, so nothing is hard-cut and no
 * coloured overlay sits on the background glow. In the web preview it can also be dragged with the mouse.
 */
export function HScroll({
  children,
  itemWidth,
  gap = 10,
  style,
  contentContainerStyle,
}: {
  children: ReactNode;
  itemWidth: number;
  gap?: number;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const ref = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const x = useSharedValue(0);
  const [viewW, setViewW] = useState(0);
  const padLeft = Number(StyleSheet.flatten(contentContainerStyle)?.paddingLeft ?? 0);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const inst = ref.current as unknown as { getScrollableNode?: () => HTMLElement } | HTMLElement | null;
    const node =
      inst && 'getScrollableNode' in inst && inst.getScrollableNode
        ? inst.getScrollableNode()
        : (inst as HTMLElement | null);
    if (!node || typeof node.addEventListener !== 'function') return;
    let startX = 0;
    let startLeft = 0;
    let down = false;
    let moved = false;
    let snapType = '';
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      // no focus on mousedown: focusing a card would scroll it back into view
      e.preventDefault();
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = node.scrollLeft;
      // CSS scroll-snap would pull it back on every move: switch it off while dragging
      snapType = node.style.scrollSnapType;
      node.style.scrollSnapType = 'none';
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      node.scrollLeft = startLeft - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      // snap to the nearest card
      const step = itemWidth + gap;
      // the DOM method: react-native-web puts its own scrollTo(x, y) on this node
      (
        Element.prototype.scrollTo as unknown as (this: HTMLElement, o: { left: number; behavior: 'smooth' }) => void
      ).call(node, {
        left: Math.round(node.scrollLeft / step) * step,
        behavior: 'smooth',
      });
      setTimeout(() => (node.style.scrollSnapType = snapType), 400);
    };
    // a drag must not open the card under the mouse
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    };
    node.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    node.addEventListener('click', onClick, true);
    node.style.cursor = 'grab';
    return () => {
      node.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      node.removeEventListener('click', onClick, true);
    };
  }, [itemWidth, gap]);

  return (
    <View style={style} onLayout={(e) => setViewW(e.nativeEvent.layout.width)}>
      <Animated.ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={itemWidth + gap}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[{ gap }, contentContainerStyle]}>
        {Children.toArray(children).map((child, i) => (
          <DepthItem key={i} left={padLeft + i * (itemWidth + gap)} width={itemWidth} viewW={viewW} x={x}>
            {child}
          </DepthItem>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

/** One card: flat and opaque inside the view, tilted away and faded where it leaves the screen. */
function DepthItem({
  left,
  width,
  viewW,
  x,
  children,
}: {
  left: number;
  width: number;
  viewW: number;
  x: SharedValue<number>;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    if (!viewW) return {};
    const pos = left - x.value; // card's left edge on screen
    const inL = -width * 0.15;
    const inR = viewW - width * 0.85;
    const range = [-width, inL, inR, viewW];
    return {
      opacity: interpolate(pos, range, [0, 1, 1, 0], Extrapolation.CLAMP),
      transform: [
        { perspective: 700 },
        { rotateY: `${interpolate(pos, range, [28, 0, 0, -28], Extrapolation.CLAMP)}deg` },
        { scale: interpolate(pos, range, [0.86, 1, 1, 0.86], Extrapolation.CLAMP) },
      ],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}
