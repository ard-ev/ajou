import type { Checkin, JournalEntry, SessionRow } from '@/db/repo';

import { addDays, dayKey } from './date';

export type DayStat = { day: string; mood: number | null; minutes: number; journaled: boolean };

/** Builds one row per day for the last `days` days, oldest first. */
export function buildDays(
  days: number,
  checkins: Checkin[],
  sessions: SessionRow[],
  journal: JournalEntry[],
  today = new Date(),
): DayStat[] {
  const moodByDay = new Map<string, number[]>();
  for (const c of checkins) moodByDay.set(c.day, [...(moodByDay.get(c.day) ?? []), c.mood]);
  for (const j of journal) {
    if (j.mood != null && !moodByDay.has(j.day)) moodByDay.set(j.day, [j.mood]);
  }
  const minByDay = new Map<string, number>();
  for (const s of sessions) minByDay.set(s.day, (minByDay.get(s.day) ?? 0) + s.seconds / 60);
  const journalDays = new Set(journal.map((j) => j.day));

  const out: DayStat[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = dayKey(addDays(today, -i));
    const moods = moodByDay.get(day);
    out.push({
      day,
      mood: moods ? moods.reduce((a, b) => a + b, 0) / moods.length : null,
      minutes: minByDay.get(day) ?? 0,
      journaled: journalDays.has(day),
    });
  }
  return out;
}

/** Consecutive active days ending today (or yesterday, so the streak survives until tonight). */
export function streak(activeDays: Set<string>, today = new Date()): number {
  let cursor = activeDays.has(dayKey(today)) ? today : addDays(today, -1);
  let n = 0;
  while (activeDays.has(dayKey(cursor))) {
    n += 1;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function activeDaySet(checkins: Checkin[], sessions: SessionRow[], journal: JournalEntry[]): Set<string> {
  return new Set([...checkins.map((c) => c.day), ...sessions.map((s) => s.day), ...journal.map((j) => j.day)]);
}

function avg(xs: number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

/** Average mood on days with and without a meditation session. */
export function moodByMeditation(days: DayStat[]): { with: number | null; without: number | null } {
  const withM = days.filter((d) => d.mood != null && d.minutes > 0).map((d) => d.mood!);
  const without = days.filter((d) => d.mood != null && d.minutes === 0).map((d) => d.mood!);
  return { with: avg(withM), without: avg(without) };
}

export function averageMood(days: DayStat[]): number | null {
  return avg(days.filter((d) => d.mood != null).map((d) => d.mood!));
}

export function totalMinutes(sessions: SessionRow[]): number {
  return Math.round(sessions.reduce((a, s) => a + s.seconds, 0) / 60);
}

/** Counts how often each feeling was picked. */
export function topFeelings(checkins: Checkin[], limit = 5): { feeling: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const c of checkins) for (const f of c.feelings) counts.set(f, (counts.get(f) ?? 0) + 1);
  return [...counts.entries()]
    .map(([feeling, count]) => ({ feeling, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
