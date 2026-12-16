import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

/**
 * Phones and foldable cover screens stay in portrait; an unfolded foldable or a tablet (shortest side ≥ 600)
 * may rotate freely. Re-evaluated whenever the window changes, e.g. when the phone is folded or unfolded.
 */
export function OrientationPolicy() {
  const { width, height } = useWindowDimensions();
  const large = Math.min(width, height) >= 600;
  useEffect(() => {
    if (Platform.OS === 'web') return;
    (large ? ScreenOrientation.unlockAsync() : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)).catch(() => {});
  }, [large]);
  return null;
}
