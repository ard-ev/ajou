import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export function tap(enabled: boolean) {
  if (!enabled || Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
}

export function success(enabled: boolean) {
  if (!enabled || Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
