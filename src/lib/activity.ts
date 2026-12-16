import { listCheckins, listJournal, listSessions } from '@/db/repo';

import { activeDaySet, streak } from './stats';

export async function currentStreak(): Promise<number> {
  const [c, s, j] = await Promise.all([listCheckins(), listSessions(), listJournal()]);
  return streak(activeDaySet(c, s, j));
}
