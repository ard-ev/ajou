/**
 * Web preview only: same API as repo.ts, stored in localStorage instead of SQLite.
 * (expo-sqlite on web needs cross-origin isolation, which simple static hosting lacks.)
 * The phone apps always use the encrypted SQLite database in repo.ts.
 */
import { dayKey } from '@/lib/date';
import { cleanText, MAX_JOURNAL, MAX_NAME, MAX_NOTE } from '@/lib/sanitize';

import type { Checkin, JournalEntry, SavedMix, SessionRow } from './repo';

export type { Checkin, JournalEntry, SavedMix, SessionRow };

type Store = {
  seq: number;
  journal: JournalEntry[];
  checkins: Checkin[];
  sessions: SessionRow[];
  mixes: SavedMix[];
  settings: Record<string, string>;
};

const KEY = 'aujou-web-preview';
const empty = (): Store => ({ seq: 0, journal: [], checkins: [], sessions: [], mixes: [], settings: {} });

let mem: Store | null = null;
function store(): Store {
  if (mem) return mem;
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    mem = raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    mem = empty();
  }
  return mem!;
}
function persist() {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(mem));
  } catch {
    // storage blocked: keep in memory
  }
}
function nextId() {
  const s = store();
  s.seq += 1;
  return s.seq;
}

type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
function changed() {
  persist();
  listeners.forEach((l) => l());
}
export { changed as notifyChanged };

const byDesc = <T extends { created_at: string }>(a: T, b: T) => b.created_at.localeCompare(a.created_at);

export async function addJournal(e: { body: string; prompt?: string | null; mood?: number | null }) {
  const now = new Date();
  store().journal.push({
    id: nextId(),
    created_at: now.toISOString(),
    day: dayKey(now),
    prompt: e.prompt ? cleanText(e.prompt, MAX_NOTE) : null,
    body: cleanText(e.body, MAX_JOURNAL),
    mood: e.mood ?? null,
  });
  changed();
}
export async function updateJournal(id: number, body: string) {
  const e = store().journal.find((x) => x.id === id);
  if (e) e.body = cleanText(body, MAX_JOURNAL);
  changed();
}
export async function deleteJournal(id: number) {
  store().journal = store().journal.filter((x) => x.id !== id);
  changed();
}
export async function getJournal(id: number) {
  return store().journal.find((x) => x.id === id) ?? null;
}
export async function listJournal(search = ''): Promise<JournalEntry[]> {
  const q = search.trim().toLowerCase();
  return store()
    .journal.filter((e) => !q || e.body.toLowerCase().includes(q))
    .sort(byDesc);
}

export async function addCheckin(c: Omit<Checkin, 'id' | 'created_at' | 'day'>, at?: Date) {
  const now = at ?? new Date();
  store().checkins.push({
    ...c,
    note: c.note ? cleanText(c.note, MAX_NOTE) : null,
    id: nextId(),
    created_at: now.toISOString(),
    day: dayKey(now),
  });
  changed();
}
export async function listCheckins(sinceDay?: string): Promise<Checkin[]> {
  return store()
    .checkins.filter((c) => !sinceDay || c.day >= sinceDay)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function addSession(s: { program_id: string; seconds: number; mode: string; startedAt: Date }) {
  if (s.seconds < 30) return;
  store().sessions.push({
    id: nextId(),
    started_at: s.startedAt.toISOString(),
    day: dayKey(s.startedAt),
    program_id: s.program_id,
    seconds: Math.round(s.seconds),
    mode: s.mode,
  });
  changed();
}
export async function listSessions(sinceDay?: string): Promise<SessionRow[]> {
  return store()
    .sessions.filter((s) => !sinceDay || s.day >= sinceDay)
    .sort((a, b) => a.started_at.localeCompare(b.started_at));
}

export async function addMix(name: string, config: object) {
  store().mixes.push({
    id: nextId(),
    created_at: new Date().toISOString(),
    name: cleanText(name, MAX_NAME),
    config: JSON.stringify(config),
  });
  changed();
}
export async function listMixes(): Promise<SavedMix[]> {
  return [...store().mixes].sort(byDesc);
}
export async function deleteMix(id: number) {
  store().mixes = store().mixes.filter((m) => m.id !== id);
  changed();
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const raw = store().settings[key];
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
export async function setSetting(key: string, value: unknown) {
  store().settings[key] = JSON.stringify(value);
  changed();
}

/** Web counterpart of database.ts wipeAll. */
export async function wipeAllWeb() {
  mem = empty();
  changed();
}
