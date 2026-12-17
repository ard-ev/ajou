import { useState, type ReactNode } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { Pressable } from './pressable';

import { colors, radius } from '@/theme/tokens';

import { IconTrash } from './icons';

const ACTION = 84;

/**
 * Row that slides left to reveal a delete button (trash can).
 * Swipe far enough and it stays open; tap the trash to delete, swipe back or tap the row to close.
 */
export function SwipeRow({
  children,
  onPress,
  onDelete,
  deleteLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  onDelete: () => void;
  deleteLabel: string;
}) {
  // a drag must not also count as a tap (on web the click still fires after a drag)
  const [drag] = useState(() => ({ moved: false }));
  const [x] = useState(() => new Animated.Value(0));
  const [open, setOpen] = useState(false);
  const snap = (to: number) => {
    setOpen(to !== 0);
    Animated.spring(x, { toValue: to, useNativeDriver: false, damping: 18, stiffness: 220 }).start();
  };
  const [responder] = useState(() => {
    let base = 0;
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        x.stopAnimation((v) => (base = v));
      },
      onPanResponderMove: (_, g) => {
        drag.moved = true;
        x.setValue(Math.min(0, Math.max(-ACTION * 1.4, base + g.dx)));
      },
      onPanResponderRelease: (_, g) => {
        setTimeout(() => (drag.moved = false), 80);
        const end = base + g.dx;
        snap(end < -ACTION / 2 || g.vx < -0.5 ? -ACTION : 0);
      },
      onPanResponderTerminate: () => snap(0),
    });
  });

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.action,
          { opacity: x.interpolate({ inputRange: [-ACTION, -12, 0], outputRange: [1, 0, 0], extrapolate: 'clamp' }) },
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={deleteLabel}
          disabled={!open}
          onPress={() => {
            snap(0);
            onDelete();
          }}
          style={styles.actionBtn}>
          <IconTrash color={colors.text} />
        </Pressable>
      </Animated.View>
      <Animated.View
        style={{ transform: [{ translateX: x }] }}
        {...responder.panHandlers}
        accessibilityActions={[{ name: 'delete', label: deleteLabel }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'delete' && onDelete()}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (drag.moved) return;
            if (open) snap(0);
            else onPress?.();
          }}>
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.md, overflow: 'hidden' },
  actionBtn: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  action: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: ACTION,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5484D',
    borderRadius: radius.md,
  },
});
