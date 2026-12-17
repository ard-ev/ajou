import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import i18n from '@/i18n';
import type { NotificationPrefs } from '@/lib/settings';

const CHANNEL = 'aujou-reminders';
const STREAK_ID = 'aujou-streak';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Re-schedules every local notification from the user's switches.
 * Each kind is independent; nothing is sent from a server.
 */
export async function rescheduleAll(prefs: NotificationPrefs, activeToday: boolean): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const anyOn = prefs.reminder || prefs.weekly || prefs.monthly || prefs.streak;
  if (!anyOn) return true;
  const granted = await ensurePermission();
  if (!granted) return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Aujou',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const t = i18n.t.bind(i18n);

  if (prefs.reminder) {
    await Notifications.scheduleNotificationAsync({
      content: { title: t('notif.reminderTitle'), body: t('notif.reminderBody'), data: { url: '/checkin' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: prefs.reminderHour,
        minute: prefs.reminderMinute,
        channelId: CHANNEL,
      },
    });
  }
  if (prefs.weekly) {
    await Notifications.scheduleNotificationAsync({
      content: { title: t('notif.weeklyTitle'), body: t('notif.weeklyBody'), data: { url: '/insights' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: prefs.weeklyDay,
        hour: prefs.weeklyHour,
        minute: prefs.weeklyMinute,
        channelId: CHANNEL,
      },
    });
  }
  if (prefs.monthly) {
    // Explicit dates for the next 12 months, so "last day of the month" works in every month.
    // The schedule is rebuilt on every app start, so it never runs out.
    for (const at of monthlyDates(prefs.monthlyDay, prefs.monthlyHour, prefs.monthlyMinute, 12, prefs.monthlyStart)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: t('notif.monthlyTitle'), body: t('notif.monthlyBody'), data: { url: '/insights' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
  }
  if (prefs.streak && !activeToday) {
    const at = new Date();
    at.setHours(prefs.streakHour, prefs.streakMinute, 0, 0);
    if (at.getTime() > Date.now()) {
      await Notifications.scheduleNotificationAsync({
        identifier: STREAK_ID,
        content: { title: t('notif.streakTitle'), body: t('notif.streakBody'), data: { url: '/sound' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
  }
  return true;
}

/**
 * The next `count` monthly dates on `day` (1–31, or -1 = last day), from now on. 29–31 fall back to the last day of
 * shorter months. `start` (YYYY-MM-DD, the date picked in the calendar) delays the first one until that day.
 */
export function monthlyDates(
  day: number,
  hour: number,
  minute: number,
  count: number,
  start?: string | null,
  now = new Date(),
): Date[] {
  const begin = start ? new Date(`${start}T00:00:00`) : null;
  const from = begin && !Number.isNaN(begin.getTime()) && begin.getTime() > now.getTime() ? begin : now;
  const out: Date[] = [];
  for (let m = 0; out.length < count && m < count + 1; m++) {
    const y = from.getFullYear();
    const mo = from.getMonth() + m;
    const last = new Date(y, mo + 1, 0).getDate();
    const d = day === -1 ? last : Math.min(Math.max(1, day), last);
    const at = new Date(y, mo, d, hour, minute, 0, 0);
    if (at.getTime() > now.getTime() && at.getTime() >= from.getTime()) out.push(at);
  }
  return out;
}

/** Called after any activity: the streak alert for today is no longer needed. */
export async function cancelStreakAlert() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(STREAK_ID).catch(() => {});
}
