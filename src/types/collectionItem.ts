export interface CollectionItem {
  id: number;
  title: string;
  description: string;
  category: string;
  completed: boolean;
  sourceId: number | null;
  createdAt: string;
}

export type NewCollectionItem = Omit<CollectionItem, "id">;
