import * as SQLite from "expo-sqlite";

const dbPromise = SQLite.openDatabaseAsync("teamup.db");

export async function initializeDatabase() {
  const db = await dbPromise;

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS collection (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      completed INTEGER NOT NULL DEFAULT 0
    );
  `);

  const columns = await db.getAllAsync<{ name: string }>(
    "PRAGMA table_info(collection);",
  );

  const hasSourceId = columns.some((column) => column.name === "sourceId");

  const hasCreatedAt = columns.some((column) => column.name === "createdAt");

  if (!hasSourceId) {
    await db.execAsync(`
      ALTER TABLE collection
      ADD COLUMN sourceId INTEGER;
    `);
  }

  if (!hasCreatedAt) {
    await db.execAsync(`
      ALTER TABLE collection
      ADD COLUMN createdAt TEXT NOT NULL DEFAULT '';
    `);
  }

  await db.runAsync(
    `UPDATE collection
     SET createdAt = ?
     WHERE createdAt = '';`,
    new Date().toISOString(),
  );

  return db;
}

export async function getDatabase() {
  return await dbPromise;
}
