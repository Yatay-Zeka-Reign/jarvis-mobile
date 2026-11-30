import * as SQLite from 'expo-sqlite';

export interface Msg { id: number; role: 'user' | 'assistant'; content: string; ts: number }
let db: SQLite.SQLiteDatabase | null = null;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('jarvis.db');
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL, content TEXT NOT NULL, ts INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, ts INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS reminders (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, at INTEGER NOT NULL, notif_id TEXT);
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
    `);
  }
  return db;
}

export async function addMessage(role: 'user' | 'assistant', content: string) {
  const d = await getDb();
  await d.runAsync('INSERT INTO messages (role, content, ts) VALUES (?, ?, ?)', role, content, Date.now());
}
export async function recentMessages(n: number): Promise<Msg[]> {
  const d = await getDb();
  const rows = await d.getAllAsync<Msg>('SELECT * FROM messages ORDER BY id DESC LIMIT ?', n);
  return rows.reverse();
}
export async function addNote(text: string) {
  const d = await getDb();
  await d.runAsync('INSERT INTO notes (text, ts) VALUES (?, ?)', text, Date.now());
}
export async function listNotes(n = 10) {
  const d = await getDb();
  return d.getAllAsync<{ id: number; text: string; ts: number }>('SELECT * FROM notes ORDER BY id DESC LIMIT ?', n);
}
export async function addReminder(text: string, at: number, notifId: string) {
  const d = await getDb();
  await d.runAsync('INSERT INTO reminders (text, at, notif_id) VALUES (?, ?, ?)', text, at, notifId);
}
export async function upcomingReminders(n = 5) {
  const d = await getDb();
  return d.getAllAsync<{ id: number; text: string; at: number }>('SELECT id, text, at FROM reminders WHERE at > ? ORDER BY at ASC LIMIT ?', Date.now(), n);
}
export async function getSetting(key: string): Promise<string | null> {
  const d = await getDb();
  const r = await d.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return r?.value ?? null;
}
export async function setSetting(key: string, value: string) {
  const d = await getDb();
  await d.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}
