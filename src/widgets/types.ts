/**
 * Everything a home-screen widget shows. The widget runs outside the app (no i18n, no database), so the app
 * sends finished, translated strings and numbers whenever its data changes.
 */
export type WidgetData = {
  streak: number;
  streakLabel: string; // "days in a row"
  todayEyebrow: string; // "Today's frequency"
  todayId: string;
  todayName: string;
  todayMeta: string; // "6 Hz · 10 min"
  todayColor: string;
  playLabel: string;
  vibeTitle: string;
  moods: string[]; // 5 labels, 1 (low) … 5 (high)
  weekTitle: string;
  weekDays: string[]; // 7 narrow weekday labels, oldest first
  weekMoods: (number | null)[]; // 1–5 or null
  weekMinutes: number;
  minutesLabel: string;
};

export const MOOD_COLORS = ['#3A3550', '#5B4A8A', '#8B5CF6', '#C084FC', '#F472B6'];

export const EMPTY_WIDGET_DATA: WidgetData = {
  streak: 0,
  streakLabel: 'days in a row',
  todayEyebrow: "Today's frequency",
  todayId: 'theta-drift',
  todayName: 'Theta Drift',
  todayMeta: '6 Hz · 10 min',
  todayColor: '#A78BFA',
  playLabel: 'Play',
  vibeTitle: "How's your vibe?",
  moods: ['meh', 'low', 'okay', 'good', 'lit'],
  weekTitle: 'Your week',
  weekDays: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  weekMoods: [null, null, null, null, null, null, null],
  weekMinutes: 0,
  minutesLabel: 'min',
};
