import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { BeatMode, Mix } from '@/audio/engine';
import { getSetting, setSetting } from '@/db/repo';
import i18n, { resolveLanguage, type LanguageSetting } from '@/i18n';

export type NotificationPrefs = {
  reminder: boolean;
  reminderHour: number;
  reminderMinute: number;
  weekly: boolean;
  monthly: boolean;
  streak: boolean;
};

export type Prefs = {
  language: LanguageSetting;
  autoMode: boolean;
  preferredMode: BeatMode;
  haptics: boolean;
  journalLock: boolean;
  safetyAccepted: boolean;
  mix: Mix;
  notifications: NotificationPrefs;
};

export const DEFAULT_PREFS: Prefs = {
  language: 'system',
  autoMode: true,
  preferredMode: 'binaural',
  haptics: true,
  journalLock: false,
  safetyAccepted: false,
  mix: { beat: 0.7, solfeggio: 0.35, background: 0.4 },
  notifications: {
    reminder: true,
    reminderHour: 20,
    reminderMinute: 0,
    weekly: true,
    monthly: true,
    streak: false,
  },
};

async function loadPrefs(): Promise<Prefs> {
  const stored = await getSetting<Partial<Prefs>>('prefs', {});
  const merged: Prefs = {
    ...DEFAULT_PREFS,
    ...stored,
    mix: { ...DEFAULT_PREFS.mix, ...stored.mix },
    notifications: { ...DEFAULT_PREFS.notifications, ...stored.notifications },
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
