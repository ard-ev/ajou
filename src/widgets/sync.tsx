import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Platform } from 'react-native';

import { todaysProgram } from '@/audio/programs';
import { listCheckins, listJournal, listSessions, subscribe } from '@/db/repo';
import { addDays, dayKey } from '@/lib/date';
import { num } from '@/lib/format';
import { activeDaySet, buildDays, streak } from '@/lib/stats';

import { WIDGETS } from './aujou-widgets';
import type { WidgetData } from './types';

/** Sends fresh, translated data to the home-screen widgets whenever the app's data or language changes. */
export function WidgetSync() {
  const { t, i18n } = useTranslation();
  useEffect(() => {
    if (Platform.OS === 'web' || WIDGETS.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const push = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const since = dayKey(addDays(new Date(), -7));
          const [c, s, j, allC, allS] = await Promise.all([
            listCheckins(since),
            listSessions(since),
            listJournal(),
            listCheckins(),
            listSessions(),
          ]);
          const days = buildDays(7, c, s, j);
          const today = todaysProgram();
          const lng = i18n.language;
          const data: WidgetData = {
            streak: streak(activeDaySet(allC, allS, j)),
            streakLabel: t('widgets.streak'),
            todayEyebrow: t('home.todays'),
            todayId: today.id,
            todayName: t(`programs.${today.id}.name`),
            todayMeta: `${num(today.beat, lng)} Hz · ${today.minutes} ${t('common.min')}`,
            todayColor: today.color,
            playLabel: t('home.play'),
            vibeTitle: t('home.vibe'),
            moods: [1, 2, 3, 4, 5].map((m) => t(`moods.${m}`)),
            weekTitle: t('widgets.week'),
            weekDays: days.map((d) => new Date(d.day + 'T12:00:00').toLocaleDateString(lng, { weekday: 'narrow' })),
            weekMoods: days.map((d) => d.mood),
            weekMinutes: Math.round(days.reduce((a, d) => a + d.minutes, 0)),
            minutesLabel: t('widgets.minutes'),
          };
          for (const w of WIDGETS) w.updateSnapshot(data);
        } catch (e) {
          console.warn('widgets', e);
        }
      }, 1000);
    };
    push();
    const unsub = subscribe(push);
    const app = AppState.addEventListener('change', (st) => st === 'active' && push());
    return () => {
      clearTimeout(timer);
      unsub();
      app.remove();
    };
  }, [t, i18n.language]);
  return null;
}
