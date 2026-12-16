import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

let unlockedUntil = 0;

/** Unlocks the journal for 5 minutes after a successful Face ID / fingerprint check. */
export async function unlockJournal(prompt: string): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  if (Date.now() < unlockedUntil) return true;
  const [hw, enrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
  if (!hw || !enrolled) return true; // nothing to check against: device passcode protects the phone
  const res = await LocalAuthentication.authenticateAsync({ promptMessage: prompt });
  if (res.success) unlockedUntil = Date.now() + 5 * 60_000;
  return res.success;
}

export function isJournalUnlocked() {
  return Platform.OS === 'web' || Date.now() < unlockedUntil;
}
