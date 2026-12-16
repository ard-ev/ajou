import { getCalendars } from 'expo-localization';

import i18n from '@/i18n';

/** Follows the phone's 12/24-hour setting; falls back to the language's usual clock. */
export function uses24h(): boolean {
  const pref = getCalendars()[0]?.uses24hourClock;
  if (typeof pref === 'boolean') return pref;
  const probe = new Date(2024, 0, 1, 15).toLocaleTimeString(i18n.language, { hour: 'numeric' });
  return /15/.test(probe);
}

/** A time of day in the app language, with the phone's 12/24-hour clock. */
export function formatClock(hour: number, minute: number): string {
  return new Date(2024, 0, 1, hour, minute).toLocaleTimeString(i18n.language, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: !uses24h(),
  });
}
