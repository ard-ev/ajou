import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import type { BeatMode, Mix } from '@/audio/engine';
import { getSetting, setSetting } from '@/db/repo';
import i18n, { resolveLanguage, type LanguageSetting } from '@/i18n';
import { setHapticsEnabled } from '@/lib/haptics';
import type { LockMethod } from '@/lib/lock';
import { DEFAULT_WIDGET_PREFS, type WidgetPrefs } from '@/widgets/types';

export type NotificationPrefs = {
  reminder: boolean;
  reminderHour: number;
  reminderMinute: number;
  weekly: boolean;
  /** 1 = Sunday … 7 = Saturday (expo-notifications weekday). */
  weeklyDay: number;
  weeklyHour: number;
  weeklyMinute: number;
  monthly: boolean;
  /** 1–31 (shorter months use their last day); -1 = last day, from older versions. */
  monthlyDay: number;
  monthlyHour: number;
  monthlyMinute: number;
  /** YYYY-MM-DD picked in the calendar: the first review comes on that day, then monthly. */
  monthlyStart?: string | null;
  streak: boolean;
  streakHour: number;
  streakMinute: number;
};

export type Prefs = {
  language: LanguageSetting;
  autoMode: boolean;
  preferredMode: BeatMode;
  haptics: boolean;
  journalLock: boolean;
  /** how the journal unlocks: Face ID / Touch ID or a 4-digit code */
  lockMethod: LockMethod;
  safetyAccepted: boolean;
  mix: Mix;
  notifications: NotificationPrefs;
  widgets: WidgetPrefs;
};

export const DEFAULT_PREFS: Prefs = {
  language: 'system',
  autoMode: true,
  preferredMode: 'binaural',
  haptics: true,
  journalLock: false,
  lockMethod: 'biometric',
  safetyAccepted: false,
  mix: { beat: 0.7, solfeggio: 0.35, background: 0.4 },
  notifications: {
    reminder: true,
    reminderHour: 20,
    reminderMinute: 0,
    weekly: true,
    weeklyDay: 1,
    weeklyHour: 19,
    weeklyMinute: 0,
    monthly: true,
    monthlyDay: 1,
    monthlyHour: 18,
    monthlyMinute: 0,
    streak: false,
    streakHour: 21,
    streakMinute: 0,
  },
  widgets: DEFAULT_WIDGET_PREFS,
};

async function loadPrefs(): Promise<Prefs> {
  const stored = await getSetting<Partial<Prefs>>('prefs', {});
  const merged: Prefs = {
    ...DEFAULT_PREFS,
    ...stored,
    mix: { ...DEFAULT_PREFS.mix, ...stored.mix },
    notifications: { ...DEFAULT_PREFS.notifications, ...stored.notifications },
    widgets: { ...DEFAULT_PREFS.widgets, ...stored.widgets },
  };
  await i18n.changeLanguage(resolveLanguage(merged.language));
  return merged;
}

type Ctx = {
  prefs: Prefs;
  loaded: boolean;
  update: (patch: Partial<Prefs>) => Promise<void>;
  reload: () => Promise<void>;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    const merged = await loadPrefs();
    setPrefs(merged);
    setLoaded(true);
  }, []);

  useEffect(() => {
    let alive = true;
    loadPrefs()
      .catch((e) => {
        console.warn('settings load failed', e);
        return DEFAULT_PREFS;
      })
      .then((merged) => {
        if (!alive) return;
        setPrefs(merged);
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  // every button's haptic knock follows the Haptics switch
  useEffect(() => {
    setHapticsEnabled(prefs.haptics);
  }, [prefs.haptics]);

  // "System": follow the phone's language, also when it is changed while the app is in the background.
  useEffect(() => {
    if (prefs.language !== 'system') return;
    const sync = () => {
      const lng = resolveLanguage('system');
      if (i18n.language !== lng) i18n.changeLanguage(lng);
    };
    sync();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && sync());
    return () => sub.remove();
  }, [prefs.language]);

  const update = useCallback(
    async (patch: Partial<Prefs>) => {
      const next = { ...prefs, ...patch };
      setPrefs(next);
      if (patch.language) await i18n.changeLanguage(resolveLanguage(patch.language));
      await setSetting('prefs', next);
    },
    [prefs],
  );

  const value = useMemo(() => ({ prefs, loaded, update, reload }), [prefs, loaded, update, reload]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings outside SettingsProvider');
  return ctx;
}
