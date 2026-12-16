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
        weekday: 1, // Sunday
        hour: 19,
        minute: 0,
        channelId: CHANNEL,
      },
    });
  }
  if (prefs.monthly) {
    await Notifications.scheduleNotificationAsync({
      content: { title: t('notif.monthlyTitle'), body: t('notif.monthlyBody'), data: { url: '/insights' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
        day: 1,
        hour: 18,
        minute: 0,
        channelId: CHANNEL,
      },
    });
  }
  if (prefs.streak && !activeToday) {
    const at = new Date();
    at.setHours(21, 0, 0, 0);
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

/** Called after any activity: the streak alert for today is no longer needed. */
export async function cancelStreakAlert() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(STREAK_ID).catch(() => {});
}
