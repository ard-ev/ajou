import { useEffect, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Platform } from 'react-native';

import { getProgram, todaysProgram } from '@/audio/programs';
import { listCheckins, listJournal, listSessions, subscribe } from '@/db/repo';
import { addDays, dayKey } from '@/lib/date';
import { num } from '@/lib/format';
import { useSettings } from '@/lib/settings';
import { activeDaySet, buildDays, streak } from '@/lib/stats';

import { WIDGETS } from './aujou-widgets';
import { EMPTY_WIDGET_DATA, WIDGET_THEMES, type WidgetData } from './types';

// The data last sent to the widgets, so You → Widgets can preview exactly what the home screen shows.
let current: WidgetData = EMPTY_WIDGET_DATA;
const listeners = new Set<() => void>();
function publish(data: WidgetData) {
  current = data;
  listeners.forEach((l) => l());
}

export function useWidgetData(): WidgetData {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

/** Sends fresh, translated data to the home-screen widgets whenever the app's data, language or widget settings change. */
export function WidgetSync() {
  const { t, i18n } = useTranslation();
  const { prefs, loaded } = useSettings();
  const w = prefs.widgets;
  useEffect(() => {
    if (!loaded) return;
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
          const auto = w.program === 'auto';
          const program = (!auto && getProgram(w.program)) || todaysProgram();
          const theme = WIDGET_THEMES[w.theme] ?? WIDGET_THEMES.violet;
          const lng = i18n.language;
          const data: WidgetData = {
            bg: theme.bg,
            accent: theme.accent,
            showStreak: w.showStreak,
            streak: streak(activeDaySet(allC, allS, j)),
            streakLabel: t('widgets.streak'),
            todayEyebrow: auto ? t('home.todays') : t('widgets.favorite'),
            todayId: program.id,
            todayName: t(`programs.${program.id}.name`),
            todayMeta: `${num(program.beat, lng)} Hz · ${program.minutes} ${t('common.min')}`,
            todayColor: program.color,
            playLabel: t('home.play'),
            vibeTitle: t('home.vibe'),
            moods: [1, 2, 3, 4, 5].map((m) => t(`moods.${m}`)),
            weekTitle: t('widgets.week'),
            weekDays: days.map((d) => new Date(d.day + 'T12:00:00').toLocaleDateString(lng, { weekday: 'narrow' })),
            weekMoods: days.map((d) => d.mood),
            weekMinutes: Math.round(days.reduce((a, d) => a + d.minutes, 0)),
            minutesLabel: t('widgets.minutes'),
          };
          publish(data);
          if (Platform.OS !== 'web') for (const widget of WIDGETS) widget.updateSnapshot(data);
        } catch (e) {
          console.warn('widgets', e);
        }
      }, 600);
    };
    push();
    const unsub = subscribe(push);
    const app = AppState.addEventListener('change', (st) => st === 'active' && push());
    return () => {
      clearTimeout(timer);
      unsub();
      app.remove();
    };
  }, [t, i18n.language, loaded, w.theme, w.program, w.showStreak]);
  return null;
}
