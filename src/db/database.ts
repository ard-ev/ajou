import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

const DB_NAME = 'aujou.db';
const KEY_NAME = 'aujou.db.key';

/**
 * The database key lives in the iOS Keychain / Android Keystore (expo-secure-store).
 * The database file is encrypted with SQLCipher (enabled via the expo-sqlite config plugin).
 */
async function getOrCreateKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(KEY_NAME);
  if (existing) return existing;
  const bytes = Crypto.getRandomBytes(32);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(KEY_NAME, hex, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
  return hex;
}

const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS journal (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    day TEXT NOT NULL,
    prompt TEXT,
    body TEXT NOT NULL,
    mood INTEGER
  );
  CREATE INDEX IF NOT EXISTS journal_day ON journal(day);
  CREATE TABLE IF NOT EXISTS checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    day TEXT NOT NULL,
    mood INTEGER NOT NULL,
    feelings TEXT NOT NULL DEFAULT '[]',
    energy INTEGER,
    sleep INTEGER,
    stress INTEGER,
    factors TEXT NOT NULL DEFAULT '[]',
    note TEXT
  );
  CREATE INDEX IF NOT EXISTS checkins_day ON checkins(day);
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    day TEXT NOT NULL,
    program_id TEXT NOT NULL,
    seconds INTEGER NOT NULL,
    mode TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_day ON sessions(day);
  CREATE TABLE IF NOT EXISTS mixes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    name TEXT NOT NULL,
    config TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
];

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  if (Platform.OS !== 'web') {
    const key = await getOrCreateKey();
    await db.execAsync(`PRAGMA key = "x'${key}'";`);
  }
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
  return db;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) dbPromise = open();
  return dbPromise;
}

/** Deletes every row. The encryption key stays so the empty database still opens. */
export async function wipeAll(): Promise<void> {
  const db = await getDb();
  await db.execAsync(
    'DELETE FROM journal; DELETE FROM checkins; DELETE FROM sessions; DELETE FROM mixes; DELETE FROM settings; VACUUM;',
  );
}
