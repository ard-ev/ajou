import { useEffect, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Platform } from 'react-native';

import { getProgram, todaysProgram } from '@/audio/programs';
import { addCheckin, getSetting, listCheckins, listJournal, listSessions, setSetting, subscribe } from '@/db/repo';
import { addDays, dayKey } from '@/lib/date';
import { num } from '@/lib/format';
import { useSettings } from '@/lib/settings';
import { activeDaySet, buildDays, streak } from '@/lib/stats';

import { onWidgetPress, readWidgetMoods, WIDGETS } from './aujou-widgets';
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

/**
 * Turns moods tapped on the vibe widget into check-ins. Each tap carries its time; the newest one stored is
 * remembered, so a tap is never saved twice even if the widget still holds it.
 */
async function importWidgetMoods() {
  if (Platform.OS !== 'ios') return;
  const taps = await readWidgetMoods().catch(() => []);
  if (!taps.length) return;
  const last = await getSetting<number>('widgetMoodAt', 0);
  const fresh = taps.filter((x) => x.at > last && x.mood >= 1 && x.mood <= 5).sort((a, b) => a.at - b.at);
  if (!fresh.length) return;
  await setSetting('widgetMoodAt', fresh[fresh.length - 1].at);
  for (const x of fresh) {
    await addCheckin(
      { mood: x.mood, feelings: [], energy: null, sleep: null, stress: null, factors: [], note: null },
      new Date(x.at),
    );
  }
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
          await importWidgetMoods();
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
            vibeSaved: t('widgets.vibeSaved'),
            todayMood: c.filter((x) => x.day === dayKey()).at(-1)?.mood ?? null,
            pending: [],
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
    const offWidget = onWidgetPress(push);
    const app = AppState.addEventListener('change', (st) => st === 'active' && push());
    return () => {
      clearTimeout(timer);
      unsub();
      offWidget();
      app.remove();
    };
  }, [t, i18n.language, loaded, w.theme, w.program, w.showStreak]);
  return null;
}
