import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Animated, Easing, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { onTabReselect } from '@/lib/tab-reselect';
import { colors } from '@/theme/tokens';

const THRESHOLD = 90; // a long pull, so a normal scroll never reloads by accident
const MAX = 140;

/**
 * Vertical ScrollView with pull-to-refresh. Native uses the system RefreshControl; the web preview gets the
 * same gesture with touch or mouse, because react-native-web has no RefreshControl.
 */
export function PullRefreshScroll({
  children,
  onRefresh,
  topOffset = 0,
  reloadOnTabReselect = false,
}: {
  children: ReactNode;
  onRefresh: () => Promise<void> | void;
  topOffset?: number;
  /** Only the page that is on screen should react when its tab is tapped again. */
  reloadOnTabReselect?: boolean;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const runRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!reloadOnTabReselect) return;
    return onTabReselect(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      runRef.current();
    });
  }, [reloadOnTabReselect]);
  const run = async () => {
    setRefreshing(true);
    const started = Date.now();
    try {
      await onRefresh();
    } finally {
      // keep the spinner visible long enough to read as "reloaded"
      setTimeout(() => setRefreshing(false), Math.max(0, 550 - (Date.now() - started)));
    }
  };
  useEffect(() => {
    runRef.current = run;
  });

  if (Platform.OS !== 'web') {
    return (
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={run}
            tintColor={colors.violetSoft}
            colors={[colors.violet, colors.pink, colors.ember]}
            progressBackgroundColor={colors.surface}
            progressViewOffset={topOffset}
          />
        }>
        {children}
      </ScrollView>
    );
  }
  return (
    <WebPull refreshing={refreshing} onRefresh={run} topOffset={topOffset} scrollRef={scrollRef}>
      {children}
    </WebPull>
  );
}

function WebPull({
  children,
  refreshing,
  onRefresh,
  topOffset,
  scrollRef,
}: {
  children: ReactNode;
  refreshing: boolean;
  onRefresh: () => void;
  topOffset: number;
  scrollRef: RefObject<ComponentRef<typeof ScrollView> | null>;
}) {
  // plain mutable box, changed only through its own methods (scroll offset and the latest callback)
  const [box] = useState(() => {
    const b = { y: 0, cb: onRefresh, setY: (v: number) => (b.y = v), setCb: (f: () => void) => (b.cb = f) };
    return b;
  });
  useEffect(() => {
    box.setCb(onRefresh);
  }, [box, onRefresh]);
  const [state] = useState(() => ({ pull: new Animated.Value(0), spin: new Animated.Value(0) }));
  const rootRef = useRef<ComponentRef<typeof View>>(null);

  // DOM listeners: react-native-web's responder system loses a mouse drag to text selection, so track it directly
  useEffect(() => {
    const node = rootRef.current as unknown as HTMLElement | null;
    if (!node) return;
    let start: { x: number; y: number } | null = null;
    let engaged = false;
    let dy = 0;
    const down = (x: number, y: number) => {
      start = box.y <= 0 ? { x, y } : null;
      engaged = false;
      dy = 0;
    };
    const move = (x: number, y: number, e: Event) => {
      if (!start) return;
      dy = y - start.y;
      if (!engaged) {
        if (box.y > 0 || dy < 0) return void (start = null);
        if (dy > 10 && dy > Math.abs(x - start.x) * 1.5) engaged = true;
        else return;
      }
      e.preventDefault();
      globalThis.getSelection?.()?.removeAllRanges();
      state.pull.setValue(Math.min(MAX, Math.max(0, dy * 0.6)));
    };
    const up = () => {
      if (engaged) {
        if (dy * 0.6 >= THRESHOLD) box.cb();
        Animated.spring(state.pull, { toValue: 0, useNativeDriver: false, bounciness: 6 }).start();
        // a drag must not also count as a tap on whatever was under the pointer
        const eat = (ev: Event) => (ev.stopPropagation(), ev.preventDefault());
        node.addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => node.removeEventListener('click', eat, { capture: true }), 50);
      }
      start = null;
      engaged = false;
    };
    const pDown = (e: PointerEvent) => e.pointerType === 'mouse' && e.button === 0 && down(e.clientX, e.clientY);
    const pMove = (e: PointerEvent) => e.pointerType === 'mouse' && move(e.clientX, e.clientY, e);
    const pUp = (e: PointerEvent) => e.pointerType === 'mouse' && up();
    const tStart = (e: TouchEvent) => e.touches.length === 1 && down(e.touches[0].clientX, e.touches[0].clientY);
    const tMove = (e: TouchEvent) => move(e.touches[0].clientX, e.touches[0].clientY, e);
    node.addEventListener('pointerdown', pDown);
    window.addEventListener('pointermove', pMove);
    window.addEventListener('pointerup', pUp);
    node.addEventListener('touchstart', tStart, { passive: true });
    node.addEventListener('touchmove', tMove, { passive: false });
    node.addEventListener('touchend', up);
    node.addEventListener('touchcancel', up);
    return () => {
      node.removeEventListener('pointerdown', pDown);
      window.removeEventListener('pointermove', pMove);
      window.removeEventListener('pointerup', pUp);
      node.removeEventListener('touchstart', tStart);
      node.removeEventListener('touchmove', tMove);
      node.removeEventListener('touchend', up);
      node.removeEventListener('touchcancel', up);
    };
  }, [box, state]);

  const [loop] = useState(() =>
    Animated.loop(Animated.timing(state.spin, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: false })),
  );
  useEffect(() => {
    if (refreshing) loop.start();
    else loop.stop();
  }, [refreshing, loop]);

  const progress = state.pull.interpolate({ inputRange: [0, THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const shown = refreshing ? 1 : progress;
  const rotate = refreshing
    ? state.spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })
    : state.pull.interpolate({ inputRange: [0, MAX], outputRange: ['0deg', '300deg'] });
  const translateY = refreshing ? 56 : state.pull.interpolate({ inputRange: [0, MAX], outputRange: [0, 70] });

  return (
    <View ref={rootRef} style={styles.fill}>
      <Animated.View
        pointerEvents="none"
        accessibilityLabel={refreshing ? 'Refreshing' : undefined}
        style={[styles.badge, { top: topOffset - 30, opacity: shown, transform: [{ translateY }, { scale: shown }, { rotate }] }]}>
        <View style={styles.arc} />
      </Animated.View>
      <Animated.View style={[styles.fill, { transform: [{ translateY: refreshing ? 0 : Animated.multiply(state.pull, 0.5) }] }]}>
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={(e) => {
            box.setY(e.nativeEvent.contentOffset.y);
          }}>
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  badge: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,16,34,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(196,181,253,0.35)',
    shadowColor: colors.violet,
    shadowOpacity: 0.6,
    shadowRadius: 14,
  },
  arc: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2.5,
    borderColor: colors.violetSoft,
    borderTopColor: 'transparent',
  },
});
