import type { SQLiteDatabase } from "expo-sqlite";
import type {
    CollectionItem,
    NewCollectionItem,
} from "../types/collectionItem";

export async function getAllItems(
  db: SQLiteDatabase,
): Promise<CollectionItem[]> {
  const rows = await db.getAllAsync<{
    id: number;
    title: string;
    description: string;
    category: string;
    completed: number;
    sourceId: number | null;
    createdAt: string;
  }>("SELECT * FROM collection ORDER BY id DESC;");

  return rows.map((row) => ({
    ...row,
    completed: row.completed === 1,
  }));
}

export async function addItem(
  db: SQLiteDatabase,
  item: NewCollectionItem,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO collection
      (title, description, category, completed, sourceId, createdAt)
     VALUES (?, ?, ?, ?, ?, ?);`,
    item.title,
    item.description,
    item.category,
    item.completed ? 1 : 0,
    item.sourceId,
    item.createdAt,
  );
}

export async function updateItem(
  db: SQLiteDatabase,
  item: CollectionItem,
): Promise<void> {
  await db.runAsync(
    `UPDATE collection
     SET title = ?, description = ?, category = ?, completed = ?
     WHERE id = ?;`,
    item.title,
    item.description,
    item.category,
    item.completed ? 1 : 0,
    item.id,
  );
}

export async function deleteItem(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync("DELETE FROM collection WHERE id = ?;", id);
}
