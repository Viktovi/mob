import * as FileSystem from "expo-file-system/legacy";

const FILE_NAME = "collection.json";
function getCollectionFileUri(): string {
  if (!FileSystem.documentDirectory) {
    throw new Error("Директорія документів недоступна");
  }
  return FileSystem.documentDirectory + FILE_NAME;
}

export async function saveCollectionToFile(data: unknown): Promise<string> {
  const fileUri = getCollectionFileUri();
  const json = JSON.stringify(data, null, 2);
  await FileSystem.writeAsStringAsync(fileUri, json);
  return fileUri;
}

export async function readCollectionFromFile(): Promise<unknown> {
  const fileUri = getCollectionFileUri();
  const info = await FileSystem.getInfoAsync(fileUri);
  if (!info.exists) {
    throw new Error("Файл колекції ще не створено");
  }
  const content = await FileSystem.readAsStringAsync(fileUri);
  try {
    return JSON.parse(content);
  } catch {
    throw new Error("Файл містить некоректний формат JSON");
  }
}

export async function deleteCollectionFile(): Promise<boolean> {
  const fileUri = getCollectionFileUri();
  const info = await FileSystem.getInfoAsync(fileUri);
  if (!info.exists) {
    return false;
  }
  await FileSystem.deleteAsync(fileUri);
  return true;
}
