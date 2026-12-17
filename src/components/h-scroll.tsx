import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Platform, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';

import { EdgeFade } from './edge-fade';

/**
 * Horizontal carousel: swipe on phones, snaps card by card.
 * In the web preview it can also be dragged with the mouse.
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
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);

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
    <View style={style}>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={itemWidth + gap}
        decelerationRate="fast"
        contentContainerStyle={[{ gap }, contentContainerStyle]}>
        {children}
      </ScrollView>
      {/* cards slide out softly at the screen edges */}
      <EdgeFade side="left" size={18} strength={0.85} />
      <EdgeFade side="right" size={40} strength={0.92} />
    </View>
  );
}
