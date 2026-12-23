import type { NewCollectionItem } from "../../types/collectionItem";

const BASE_URL = "https://dummyjson.com";
export interface RemotePost {
  id: number;
  title: string;
  body: string;
  tags?: string[];
}

export async function fetchCollection(
  endpoint: string,
  dataKey: string,
): Promise<RemotePost[]> {
  const response = await fetch(`${BASE_URL}/${endpoint}?limit=20`);

  if (!response.ok) {
    throw new Error("Помилка отримання даних із сервера");
  }

  const result = await response.json();
  const items = result[dataKey];

  if (!Array.isArray(items)) {
    throw new Error("Невірна структура відповіді API");
  }

  return items;
}

export function mapRemoteToCollectionItem(
  remoteItem: RemotePost,
): NewCollectionItem {
  return {
    title: remoteItem.title,
    description: remoteItem.body,
    category: remoteItem.tags?.[0] || "Інше",
    completed: false,
    sourceId: Number(remoteItem.id) || null,
    createdAt: new Date().toISOString(),
  };
}
