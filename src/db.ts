import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import type { Priority, RepeatRule, Settings, Task } from './types';

const SCHEMA_VERSION = 1;
const DB_NAME = 'remindo.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Opens (and migrates) the database. Async because expo-sqlite's web worker
 * loads asynchronously — always `await initDb()` before touching data.
 */
export function initDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await migrate(db);
      return db;
    })();
  }
  return dbPromise;
}

async function migrate(db: SQLite.SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      notes TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at INTEGER,
      priority TEXT NOT NULL DEFAULT 'none',
      tags TEXT NOT NULL DEFAULT '[]',
      remind_enabled INTEGER NOT NULL DEFAULT 0,
      remind_time TEXT,
      remind_date TEXT,
      repeat_rule TEXT NOT NULL DEFAULT 'none',
      sound TEXT NOT NULL DEFAULT 'default',
      next_fire_at INTEGER,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(completed);
    CREATE INDEX IF NOT EXISTS idx_tasks_next_fire ON tasks(next_fire_at);
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    PRAGMA user_version = ${SCHEMA_VERSION};
  `);
}

// ---------- row mapping ----------

interface TaskRow {
  id: string;
  title: string;
  notes: string | null;
  completed: number;
  completed_at: number | null;
  priority: Priority;
  tags: string;
  remind_enabled: number;
  remind_time: string | null;
  remind_date: string | null;
  repeat_rule: RepeatRule;
  sound: string;
  next_fire_at: number | null;
  created_at: number;
}

function toTask(r: TaskRow): Task {
  let tags: string[] = [];
  try {
    tags = JSON.parse(r.tags);
  } catch {
    tags = [];
  }
  return {
    id: r.id,
    title: r.title,
    notes: r.notes,
    completed: r.completed === 1,
    completedAt: r.completed_at,
    priority: r.priority,
    tags: Array.isArray(tags) ? tags : [],
    remindEnabled: r.remind_enabled === 1,
    remindTime: r.remind_time,
    remindDate: r.remind_date,
    repeatRule: r.repeat_rule,
    sound: r.sound,
    nextFireAt: r.next_fire_at,
    createdAt: r.created_at,
  };
}

// ---------- tasks ----------

export async function listTasks(): Promise<Task[]> {
  const db = await initDb();
  const rows = await db.getAllAsync<TaskRow>('SELECT * FROM tasks ORDER BY completed ASC, created_at DESC');
  return rows.map(toTask);
}

export async function getTask(id: string): Promise<Task | null> {
  const db = await initDb();
  const row = await db.getFirstAsync<TaskRow>('SELECT * FROM tasks WHERE id = ?', [id]);
  return row ? toTask(row) : null;
}

export async function insertTask(t: Omit<Task, 'id' | 'createdAt'> & { id?: string }): Promise<Task> {
  const db = await initDb();
  const id = t.id ?? Crypto.randomUUID();
  const createdAt = Date.now();
  await db.runAsync(
    `INSERT INTO tasks (id, title, notes, completed, completed_at, priority, tags,
      remind_enabled, remind_time, remind_date, repeat_rule, sound, next_fire_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      t.title,
      t.notes ?? null,
      t.completed ? 1 : 0,
      t.completedAt,
      t.priority,
      JSON.stringify(t.tags),
      t.remindEnabled ? 1 : 0,
      t.remindTime,
      t.remindDate,
      t.repeatRule,
      t.sound,
      t.nextFireAt,
      createdAt,
    ]
  );
  return (await getTask(id))!;
}

export async function updateTask(id: string, patch: Partial<Task>) {
  const db = await initDb();
  const fields: string[] = [];
  const values: (string | number | null)[] = [];
  const map: Record<string, string> = {
    title: 'title',
    notes: 'notes',
    priority: 'priority',
    repeatRule: 'repeat_rule',
    remindTime: 'remind_time',
    remindDate: 'remind_date',
    sound: 'sound',
    nextFireAt: 'next_fire_at',
  };
  for (const [key, col] of Object.entries(map)) {
    if (key in patch) {
      fields.push(`${col} = ?`);
      values.push(((patch as Record<string, unknown>)[key] ?? null) as string | null);
    }
  }
  if ('completed' in patch) {
    fields.push('completed = ?', 'completed_at = ?');
    values.push(patch.completed ? 1 : 0, patch.completed ? Date.now() : null);
  }
  if ('remindEnabled' in patch) {
    fields.push('remind_enabled = ?');
    values.push(patch.remindEnabled ? 1 : 0);
  }
  if ('tags' in patch) {
    fields.push('tags = ?');
    values.push(JSON.stringify(patch.tags ?? []));
  }
  if (fields.length === 0) return;
  values.push(id);
  await db.runAsync(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function deleteTask(id: string) {
  const db = await initDb();
  await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}

export async function setTaskCompleted(id: string, completed: boolean) {
  await updateTask(id, { completed });
}

export async function clearCompleted() {
  const db = await initDb();
  await db.runAsync('DELETE FROM tasks WHERE completed = 1');
}

// ---------- settings ----------

export async function getSetting(key: string): Promise<string | null> {
  const db = await initDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  const db = await initDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}

export async function getSettings(): Promise<Settings> {
  const [lockEnabled, pinHash, pinSalt, biometricEnabled] = await Promise.all([
    getSetting('lock_enabled'),
    getSetting('pin_hash'),
    getSetting('pin_salt'),
    getSetting('biometric_enabled'),
  ]);
  return {
    lockEnabled: lockEnabled === '1',
    pinHash,
    pinSalt,
    biometricEnabled: biometricEnabled === '1',
  };
}
