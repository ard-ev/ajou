import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, View } from 'react-native';

/**
 * Swipe right to go back.
 * On iOS/Android the native stack already does this (full-screen swipe, system back gesture),
 * so this only adds it to the web preview, with the screen following the finger or mouse.
 */
export function SwipeBack({ children, onBack }: { children: ReactNode; onBack?: () => void }) {
  const [x] = useState(() => new Animated.Value(0));
  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderMove: (_, g) => x.setValue(Math.max(0, g.dx)),
      onPanResponderRelease: (_, g) => {
        if (g.dx > 90 || g.vx > 0.6) {
          Animated.timing(x, { toValue: 500, duration: 160, useNativeDriver: false }).start(() => {
            if (onBack) onBack();
            else if (router.canGoBack()) router.back();
            x.setValue(0);
          });
        } else Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
      },
      onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
    }),
  );

  if (Platform.OS !== 'web') return <View style={{ flex: 1 }}>{children}</View>;
  return (
    <Animated.View style={{ flex: 1, transform: [{ translateX: x }] }} {...responder.panHandlers}>
      {children}
    </Animated.View>
  );
}
