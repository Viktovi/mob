import * as SQLite from "expo-sqlite";

const dbPromise = SQLite.openDatabaseAsync("teamup.db");
export async function initDatabase() {
  const db = await dbPromise;

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS collection (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      completed INTEGER NOT NULL DEFAULT 0
    );
  `);
}

export async function getItems() {
  const db = await dbPromise;

  return await db.getAllAsync<{
    id: number;
    title: string;
    description: string;
    category: string;
    completed: number;
  }>("SELECT * FROM collection ORDER BY id DESC;");
}

export async function addItem(
  title: string,
  description: string,
  category: string,
) {
  const db = await dbPromise;

  await db.runAsync(
    `INSERT INTO collection (title, description, category, completed)
     VALUES (?, ?, ?, 0);`,
    title,
    description,
    category,
  );
}

export async function updateItem(
  id: number,
  title: string,
  description: string,
  category: string,
) {
  const db = await dbPromise;

  await db.runAsync(
    `UPDATE collection
     SET title = ?, description = ?, category = ?
     WHERE id = ?;`,
    title,
    description,
    category,
    id,
  );
}

export async function deleteItem(id: number) {
  const db = await dbPromise;
  await db.runAsync("DELETE FROM collection WHERE id = ?;", id);
}

export async function toggleItem(id: number, completed: boolean) {
  const db = await dbPromise;
  await db.runAsync(
    "UPDATE collection SET completed = ? WHERE id = ?;",
    completed ? 1 : 0,
    id,
  );
}
