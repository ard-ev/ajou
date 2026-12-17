import type { ComponentRef, Ref } from 'react';
import { Pressable as RNPressable, type GestureResponderEvent, type PressableProps } from 'react-native';

import { press } from '@/lib/haptics';

/**
 * React Native's Pressable with a light haptic knock the moment a button is pressed (only when it does
 * something, and only if haptics are on in settings). Use it everywhere instead of the plain one.
 */
export function Pressable({
  onPressIn,
  ref,
  ...props
}: PressableProps & { ref?: Ref<ComponentRef<typeof RNPressable>> }) {
  const handlePressIn = (e: GestureResponderEvent) => {
    if (!props.disabled && (props.onPress || props.onLongPress)) press();
    onPressIn?.(e);
  };
  return <RNPressable ref={ref} {...props} onPressIn={handlePressIn} />;
}
