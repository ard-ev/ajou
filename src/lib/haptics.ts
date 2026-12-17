import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Mirrors the "Haptics" switch under You → Sound; the settings provider keeps it in sync.
let enabledByUser = true;
export function setHapticsEnabled(on: boolean) {
  enabledByUser = on;
}

const allowed = (enabled: boolean) => enabled && enabledByUser && Platform.OS !== 'web';

export function tap(enabled = true) {
  if (!allowed(enabled)) return;
  Haptics.selectionAsync().catch(() => {});
}

/** The short, soft knock every button gives when it is pressed. */
export function press() {
  if (!allowed(true)) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** The gentle beat that follows the orb (and the breathing guide) while a session plays. */
export function pulse(strength: 'soft' | 'light' | 'medium' = 'soft') {
  if (!allowed(true)) return;
  const style = {
    soft: Haptics.ImpactFeedbackStyle.Soft,
    light: Haptics.ImpactFeedbackStyle.Light,
    medium: Haptics.ImpactFeedbackStyle.Medium,
  }[strength];
  Haptics.impactAsync(style).catch(() => {});
}

export function success(enabled = true) {
  if (!allowed(enabled)) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
