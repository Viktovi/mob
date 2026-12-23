import type { SQLiteDatabase } from "expo-sqlite";
import { useCallback, useEffect, useState } from "react";
import { initializeDatabase } from "../database/database";
import {
    addItem,
    deleteItem,
    getAllItems,
    updateItem,
} from "../database/itemRepository";
import type {
    CollectionItem,
    NewCollectionItem,
} from "../types/collectionItem";

export function useCollection() {
  const [db, setDb] = useState<SQLiteDatabase | null>(null);
  const [items, setItems] = useState<CollectionItem[]>([]);
  const [dbError, setDbError] = useState("");
  const [databaseReady, setDatabaseReady] = useState(false);
  const reloadItems = useCallback(async () => {
    if (!db) {
      return;
    }
    try {
      const result = await getAllItems(db);
      setItems(result);
      setDbError("");
    } catch {
      setDbError("Не вдалося отримати записи з бази даних");
    }
  }, [db]);

  useEffect(() => {
    let isActive = true;

    async function setupDatabase() {
      try {
        const database = await initializeDatabase();

        if (!isActive) {
          return;
        }

        setDb(database);

        const result = await getAllItems(database);

        if (!isActive) {
          return;
        }

        setItems(result);
        setDatabaseReady(true);
        setDbError("");
      } catch {
        if (isActive) {
          setDbError("Не вдалося підключитися до бази даних");
        }
      }
    }
    setupDatabase();
    return () => {
      isActive = false;
    };
  }, []);

  const addCollectionItem = async (item: NewCollectionItem) => {
    if (!db) {
      throw new Error("База даних ще не готова");
    }
    await addItem(db, item);
    await reloadItems();
  };

  const updateCollectionItem = async (item: CollectionItem) => {
    if (!db) {
      throw new Error("База даних ще не готова");
    }
    await updateItem(db, item);
    await reloadItems();
  };

  const deleteCollectionItem = async (id: number) => {
    if (!db) {
      throw new Error("База даних ще не готова");
    }
    await deleteItem(db, id);
    await reloadItems();
  };

  const toggleCollectionItem = async (id: number) => {
    const item = items.find((current) => current.id === id);
    if (!item) {
      return;
    }
    await updateCollectionItem({
      ...item,
      completed: !item.completed,
    });
  };
  return {
    items,
    dbError,
    databaseReady,
    reloadItems,
    addCollectionItem,
    updateCollectionItem,
    deleteCollectionItem,
    toggleCollectionItem,
  };
}
