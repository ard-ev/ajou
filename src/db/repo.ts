import { dayKey } from '@/lib/date';
import { cleanText, likeEscape, MAX_JOURNAL, MAX_NAME, MAX_NOTE } from '@/lib/sanitize';
import { getDb } from './database';

// ---- change notifications ---------------------------------------------------

type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
function changed() {
  listeners.forEach((l) => l());
}

// ---- types -----------------------------------------------------------------

export type JournalEntry = {
  id: number;
  created_at: string;
  day: string;
  prompt: string | null;
  body: string;
  mood: number | null;
};

export type Checkin = {
  id: number;
  created_at: string;
  day: string;
  mood: number;
  feelings: string[];
  energy: number | null;
  sleep: number | null;
  stress: number | null;
  factors: string[];
  note: string | null;
};

export type SessionRow = {
  id: number;
  started_at: string;
  day: string;
  program_id: string;
  seconds: number;
  mode: string;
};

export type SavedMix = { id: number; name: string; config: string; created_at: string };

// ---- journal ---------------------------------------------------------------

export async function addJournal(e: { body: string; prompt?: string | null; mood?: number | null }) {
  const db = await getDb();
  const now = new Date();
  await db.runAsync(
    'INSERT INTO journal (created_at, day, prompt, body, mood) VALUES (?, ?, ?, ?, ?)',
    now.toISOString(),
    dayKey(now),
    e.prompt ? cleanText(e.prompt, MAX_NOTE) : null,
    cleanText(e.body, MAX_JOURNAL),
    e.mood ?? null,
  );
  changed();
}

export async function updateJournal(id: number, body: string) {
  const db = await getDb();
  await db.runAsync('UPDATE journal SET body = ? WHERE id = ?', cleanText(body, MAX_JOURNAL), id);
  changed();
}

export async function deleteJournal(id: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM journal WHERE id = ?', id);
  changed();
}

export async function getJournal(id: number) {
  const db = await getDb();
  return db.getFirstAsync<JournalEntry>('SELECT * FROM journal WHERE id = ?', id);
}

export async function listJournal(search = ''): Promise<JournalEntry[]> {
  const db = await getDb();
  if (search.trim()) {
    return db.getAllAsync<JournalEntry>(
      "SELECT * FROM journal WHERE body LIKE ? ESCAPE '\\' ORDER BY created_at DESC",
      `%${likeEscape(cleanText(search.trim(), MAX_NAME * 2))}%`,
    );
  }
  return db.getAllAsync<JournalEntry>('SELECT * FROM journal ORDER BY created_at DESC');
}

// ---- check-ins -------------------------------------------------------------

type CheckinRaw = Omit<Checkin, 'feelings' | 'factors'> & { feelings: string; factors: string };

export async function addCheckin(c: Omit<Checkin, 'id' | 'created_at' | 'day'>, at?: Date) {
  const db = await getDb();
  const now = at ?? new Date();
  await db.runAsync(
    'INSERT INTO checkins (created_at, day, mood, feelings, energy, sleep, stress, factors, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    now.toISOString(),
    dayKey(now),
    c.mood,
    JSON.stringify(c.feelings),
    c.energy,
    c.sleep,
    c.stress,
    JSON.stringify(c.factors),
    c.note ? cleanText(c.note, MAX_NOTE) : null,
  );
  changed();
}

export async function listCheckins(sinceDay?: string): Promise<Checkin[]> {
  const db = await getDb();
  const rows = sinceDay
    ? await db.getAllAsync<CheckinRaw>('SELECT * FROM checkins WHERE day >= ? ORDER BY created_at', sinceDay)
    : await db.getAllAsync<CheckinRaw>('SELECT * FROM checkins ORDER BY created_at');
  return rows.map((r) => ({ ...r, feelings: JSON.parse(r.feelings), factors: JSON.parse(r.factors) }));
}

export async function deleteCheckin(id: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM checkins WHERE id = ?', id);
  changed();
}

// ---- sessions --------------------------------------------------------------

export async function addSession(s: { program_id: string; seconds: number; mode: string; startedAt: Date }) {
  if (s.seconds < 30) return; // ignore accidental taps
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO sessions (started_at, day, program_id, seconds, mode) VALUES (?, ?, ?, ?, ?)',
    s.startedAt.toISOString(),
    dayKey(s.startedAt),
    s.program_id,
    Math.round(s.seconds),
    s.mode,
  );
  changed();
}

export async function listSessions(sinceDay?: string): Promise<SessionRow[]> {
  const db = await getDb();
  return sinceDay
    ? db.getAllAsync<SessionRow>('SELECT * FROM sessions WHERE day >= ? ORDER BY started_at', sinceDay)
    : db.getAllAsync<SessionRow>('SELECT * FROM sessions ORDER BY started_at');
}

// ---- saved mixes -----------------------------------------------------------

export async function addMix(name: string, config: object) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO mixes (created_at, name, config) VALUES (?, ?, ?)',
    new Date().toISOString(),
    cleanText(name, MAX_NAME),
    JSON.stringify(config),
  );
  changed();
}

export async function listMixes(): Promise<SavedMix[]> {
  const db = await getDb();
  return db.getAllAsync<SavedMix>('SELECT * FROM mixes ORDER BY created_at DESC');
}

export async function deleteMix(id: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM mixes WHERE id = ?', id);
  changed();
}

// ---- settings --------------------------------------------------------------

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

export async function setSetting(key: string, value: unknown) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value),
  );
  changed();
}

export { changed as notifyChanged };
