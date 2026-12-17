/**
 * Everything a home-screen widget shows. The widget runs outside the app (no i18n, no database), so the app
 * sends finished, translated strings and numbers whenever its data changes.
 */
export type WidgetData = {
  /** Background gradient, light to dark (see WIDGET_THEMES). */
  bg: string[];
  /** Highlight colour of the theme (streak, buttons). */
  accent: string;
  showStreak: boolean;
  streak: number;
  streakLabel: string; // "days in a row"
  todayEyebrow: string; // "Today's frequency"
  todayId: string;
  todayName: string;
  todayMeta: string; // "6 Hz · 10 min"
  todayColor: string;
  playLabel: string;
  vibeTitle: string;
  /** Title once today's mood is set ("Vibe saved · tap to change"). */
  vibeSaved?: string;
  /** Latest mood logged today, 1–5. */
  todayMood?: number | null;
  /** Moods tapped on the widget that the app has not stored yet. */
  pending?: { mood: number; at: number }[];
  moods: string[]; // 5 labels, 1 (low) … 5 (high)
  weekTitle: string;
  weekDays: string[]; // 7 narrow weekday labels, oldest first
  weekMoods: (number | null)[]; // 1–5 or null
  weekMinutes: number;
  minutesLabel: string;
};

export const MOOD_COLORS = ['#3A3550', '#5B4A8A', '#8B5CF6', '#C084FC', '#F472B6'];

export type WidgetTheme = 'violet' | 'ember' | 'mint' | 'midnight';

export const WIDGET_THEMES: Record<WidgetTheme, { bg: string[]; accent: string }> = {
  violet: { bg: ['#3B2A6B', '#141022', '#07070C'], accent: '#FFD3BF' },
  ember: { bg: ['#6B2E14', '#1E110B', '#07070C'], accent: '#FFD3BF' },
  mint: { bg: ['#14524A', '#0B1A19', '#07070C'], accent: '#B5F5EA' },
  midnight: { bg: ['#16161F', '#0B0B12', '#000000'], accent: '#C4B5FD' },
};

/** What the user set under You → Widgets. */
export type WidgetPrefs = {
  theme: WidgetTheme;
  /** 'auto' = today's frequency, else a program id. */
  program: string;
  showStreak: boolean;
};

export const DEFAULT_WIDGET_PREFS: WidgetPrefs = { theme: 'violet', program: 'auto', showStreak: true };

export const EMPTY_WIDGET_DATA: WidgetData = {
  bg: WIDGET_THEMES.violet.bg,
  accent: WIDGET_THEMES.violet.accent,
  showStreak: true,
  streak: 0,
  streakLabel: 'days in a row',
  todayEyebrow: "Today's frequency",
  todayId: 'theta-drift',
  todayName: 'Theta Drift',
  todayMeta: '6 Hz · 10 min',
  todayColor: '#A78BFA',
  playLabel: 'Play',
  vibeTitle: "How's your vibe?",
  vibeSaved: 'Vibe saved',
  todayMood: null,
  pending: [],
  moods: ['meh', 'low', 'okay', 'good', 'lit'],
  weekTitle: 'Your week',
  weekDays: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  weekMoods: [null, null, null, null, null, null, null],
  weekMinutes: 0,
  minutesLabel: 'min',
};
