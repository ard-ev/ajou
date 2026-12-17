import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import { getSetting, setSetting } from '@/db/repo';

export type LockMethod = 'biometric' | 'code';

const UNLOCK_MS = 5 * 60_000;
let unlockedUntil = 0;

/** Unlocks the journal for 5 minutes after a successful Face ID / Touch ID check. */
export async function unlockJournal(prompt: string): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  if (Date.now() < unlockedUntil) return true;
  const [hw, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  if (!hw || !enrolled) return true; // nothing to check against: device passcode protects the phone
  const res = await LocalAuthentication.authenticateAsync({ promptMessage: prompt });
  if (res.success) unlockedUntil = Date.now() + UNLOCK_MS;
  return res.success;
}

export function isJournalUnlocked() {
  return Date.now() < unlockedUntil;
}

/** Locks again right away (e.g. after the lock was switched on or the code changed). */
export function relockJournal() {
  unlockedUntil = 0;
}

// ---- 4-digit code ----------------------------------------------------------
// Only a salted SHA-256 of the code is kept, inside the encrypted database; never the code itself.

const KEY = 'journalCode';
type Stored = { salt: string; hash: string };

async function digest(salt: string, code: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${code}`);
}

export async function hasJournalCode() {
  return (await getSetting<Stored | null>(KEY, null)) != null;
}

export async function setJournalCode(code: string) {
  const salt = Crypto.randomUUID();
  await setSetting(KEY, { salt, hash: await digest(salt, code) } satisfies Stored);
  failures = 0;
  blockedUntil = 0;
}

// a short pause after repeated wrong codes, growing with every further miss
let failures = 0;
let blockedUntil = 0;

/** Seconds until the next try is allowed (0 = now). */
export function codeWaitSeconds() {
  return Math.max(0, Math.ceil((blockedUntil - Date.now()) / 1000));
}

export async function verifyJournalCode(code: string): Promise<boolean> {
  if (codeWaitSeconds() > 0) return false;
  const stored = await getSetting<Stored | null>(KEY, null);
  if (!stored) return true;
  const ok = (await digest(stored.salt, code)) === stored.hash;
  if (ok) {
    failures = 0;
    unlockedUntil = Date.now() + UNLOCK_MS;
  } else {
    failures += 1;
    if (failures >= 5) blockedUntil = Date.now() + 30_000 * 2 ** Math.min(failures - 5, 4);
  }
  return ok;
}
