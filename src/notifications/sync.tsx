import { useEffect } from 'react';
import { AppState } from 'react-native';

import { listCheckins, listJournal, listSessions, subscribe } from '@/db/repo';
import { dayKey } from '@/lib/date';
import { useSettings } from '@/lib/settings';

import { rescheduleAll } from './schedule';

/** Keeps scheduled local notifications in line with the switches in settings and today's activity. */
export function NotificationSync() {
  const { prefs } = useSettings();
  const n = prefs.notifications;
  const lang = prefs.language;
  // iOS asks for notification permission on the first schedule: wait until the welcome screen is confirmed,
  // so the system dialog never covers it
  const ready = prefs.safetyAccepted;

  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const today = dayKey();
        const [c, s, j] = await Promise.all([listCheckins(today), listSessions(today), listJournal()]);
        const activeToday = c.length > 0 || s.length > 0 || j.some((e) => e.day === today);
        await rescheduleAll(n, activeToday).catch((e) => console.warn('notifications', e));
      }, 800);
    };
    run();
    const unsub = subscribe(run);
    const app = AppState.addEventListener('change', (st) => st === 'active' && run());
    return () => {
      clearTimeout(timer);
      unsub();
      app.remove();
    };
  }, [n, lang, ready]);

  return null;
}
