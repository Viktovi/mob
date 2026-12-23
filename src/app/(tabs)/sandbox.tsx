import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useCollection } from "../../hooks/useCollection";
import type { RemotePost } from "../../services/apis/dummyJsonApi";
import {
  fetchCollection,
  mapRemoteToCollectionItem,
} from "../../services/apis/dummyJsonApi";
import {
  deleteCollectionFile,
  readCollectionFromFile,
  saveCollectionToFile,
} from "../../services/storage/fileStorage";
import type { CollectionItem } from "../../types/collectionItem";

export default function Sandbox() {
  const {
    items,
    dbError,
    databaseReady,
    addCollectionItem,
    updateCollectionItem,
    deleteCollectionItem,
    toggleCollectionItem,
  } = useCollection();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");

  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  const [remoteItems, setRemoteItems] = useState<RemotePost[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [fileMessage, setFileMessage] = useState("");
  const [fileContent, setFileContent] = useState("");

  const handleSaveItem = async () => {
    if (!databaseReady) {
      setMessage("База даних ще завантажується");
      return;
    }

    if (!title.trim()) {
      setMessage("Введіть назву запису!");
      return;
    }

    try {
      setMessage("");

      if (editingId !== null) {
        const existingItem = items.find((item) => item.id === editingId);

        if (!existingItem) {
          setMessage("Запис не знайдено");
          return;
        }

        await updateCollectionItem({
          ...existingItem,
          title: title.trim(),
          description: description.trim(),
          category: category.trim() || "Загальне",
        });

        setMessage("Запис успішно відредаговано");
        setEditingId(null);
      } else {
        await addCollectionItem({
          title: title.trim(),
          description: description.trim(),
          category: category.trim() || "Загальне",
          completed: false,
          sourceId: null,
          createdAt: new Date().toISOString(),
        });

        setMessage("Новий запис успішно додано");
      }

      setTitle("");
      setDescription("");
      setCategory("");
    } catch (error) {
      console.error("Помилка збереження запису:", error);
      setMessage("Не вдалося зберегти запис у SQLite");
    }
  };

  const handleToggleItem = async (id: number) => {
    if (!databaseReady) return;

    try {
      await toggleCollectionItem(id);
      setMessage("Стан запису змінено");
    } catch (error) {
      console.error("Помилка зміни стану:", error);
      setMessage("Не вдалося змінити стан запису");
    }
  };

  const handleEditItem = (item: CollectionItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setMessage("Режим редагування запису");
  };

  const handleDeleteItem = async (id: number) => {
    if (!databaseReady) return;

    try {
      await deleteCollectionItem(id);

      if (editingId === id) {
        setEditingId(null);
        setTitle("");
        setDescription("");
        setCategory("");
      }

      setMessage("Запис успішно видалено");
    } catch (error) {
      console.error("Помилка видалення запису:", error);
      setMessage("Не вдалося видалити запис із SQLite");
    }
  };

  const handleLongPressItem = (item: CollectionItem) => {
    Alert.alert(item.title, "Оберіть дію для запису:", [
      {
        text: "Скасувати",
        style: "cancel",
      },
      {
        text: "Редагувати",
        onPress: () => handleEditItem(item),
      },
      {
        text: "Видалити",
        style: "destructive",
        onPress: () => {
          Alert.alert(
            "Підтвердження видалення",
            `Ви дійсно хочете видалити запис "${item.title}"?`,
            [
              {
                text: "Скасувати",
                style: "cancel",
              },
              {
                text: "Видалити",
                style: "destructive",
                onPress: () => handleDeleteItem(item.id),
              },
            ],
          );
        },
      },
    ]);
  };

  const loadRemoteItems = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchCollection("posts", "posts");

      setRemoteItems(data);
    } catch (error) {
      console.error("Помилка завантаження API:", error);

      setError(
        "Не вдалося завантажити дані. Перевірте підключення до інтернету.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAddRemoteItem = async (item: RemotePost) => {
    if (!databaseReady) {
      setMessage("База даних ще завантажується");
      return;
    }

    if (!item.title.trim()) {
      setMessage("Неможливо додати запис без назви");
      return;
    }

    try {
      const mappedItem = mapRemoteToCollectionItem(item);

      const alreadyExists = items.some(
        (existingItem) => existingItem.sourceId === mappedItem.sourceId,
      );

      if (alreadyExists) {
        setMessage("Цей запис уже є у вашій колекції");
        return;
      }

      await addCollectionItem(mappedItem);

      setMessage("Запис із сервера додано до колекції");
    } catch (error) {
      console.error("Помилка імпорту запису:", error);
      setMessage("Не вдалося додати запис до SQLite");
    }
  };

  const handleExport = async () => {
    try {
      if (!databaseReady) {
        setFileMessage("База даних ще не готова");
        return;
      }

      await saveCollectionToFile(items);

      setFileMessage(
        `Колекцію успішно експортовано. Кількість записів: ${items.length}`,
      );
    } catch (error) {
      console.error("Помилка експорту:", error);

      setFileMessage(
        error instanceof Error ? error.message : "Помилка експорту файлу",
      );
    }
  };

  const handleReadFile = async () => {
    try {
      const data = await readCollectionFromFile();

      setFileContent(JSON.stringify(data, null, 2));
      setFileMessage("Файл успішно прочитано");
    } catch (error) {
      console.error("Помилка читання файлу:", error);

      setFileContent("");

      setFileMessage(
        error instanceof Error ? error.message : "Помилка читання файлу",
      );
    }
  };

  const handleDeleteFile = async () => {
    try {
      const deleted = await deleteCollectionFile();

      setFileContent("");

      setFileMessage(
        deleted ? "Файл успішно видалено" : "Файл для видалення відсутній",
      );
    } catch (error) {
      console.error("Помилка видалення файлу:", error);
      setFileMessage("Не вдалося видалити JSON-файл");
    }
  };

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      console.log("Стан застосунку:", nextState);

      if (nextState === "active") {
        setMessage("Застосунок знову активний");
      } else if (nextState === "background") {
        setMessage("Застосунок працює у фоновому режимі");
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    loadRemoteItems();
  }, []);

  return (
    <ScrollView style={styles.screen}>
      <View style={styles.container}>
        <Text style={styles.title}>Моя колекція</Text>
        <Text style={styles.subtitle}>Керування ігровими записами</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Моя колекція</Text>

          <View style={styles.form}>
            <Text style={styles.formTitle}>
              {editingId !== null ? "Редагування запису" : "Новий запис"}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Назва запису *"
              placeholderTextColor="#888888"
              value={title}
              onChangeText={setTitle}
            />

            <TextInput
              style={styles.input}
              placeholder="Опис"
              placeholderTextColor="#888888"
              value={description}
              onChangeText={setDescription}
            />

            <TextInput
              style={styles.input}
              placeholder="Категорія"
              placeholderTextColor="#888888"
              value={category}
              onChangeText={setCategory}
            />

            <Pressable
              style={styles.saveButton}
              onPress={handleSaveItem}
              disabled={!databaseReady}
            >
              <Text style={styles.saveButtonText}>
                {editingId !== null ? "Зберегти зміни" : "Додати запис"}
              </Text>
            </Pressable>

            {editingId !== null && (
              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setEditingId(null);
                  setTitle("");
                  setDescription("");
                  setCategory("");
                  setMessage("Редагування скасовано");
                }}
              >
                <Text style={styles.cancelButtonText}>
                  Скасувати редагування
                </Text>
              </Pressable>
            )}
          </View>

          {dbError !== "" && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{dbError}</Text>
            </View>
          )}

          {message !== "" && (
            <View style={styles.messageBox}>
              <Text style={styles.messageText}>{message}</Text>
            </View>
          )}

          <Text style={styles.subsectionTitle}>Збережені записи</Text>

          {!databaseReady && !dbError && (
            <ActivityIndicator
              size="large"
              color="#ff3333"
              style={styles.loader}
            />
          )}

          {items.map((item) => (
            <Pressable
              key={item.id}
              style={styles.itemCard}
              onPress={() => handleToggleItem(item.id)}
              onLongPress={() => handleLongPressItem(item)}
              delayLongPress={500}
            >
              <View style={styles.itemHeader}>
                <Text style={styles.itemTitle}>{item.title}</Text>

                <Text
                  style={[
                    styles.status,
                    item.completed ? styles.completed : styles.active,
                  ]}
                >
                  {item.completed ? "Виконано" : "Активно"}
                </Text>
              </View>

              <Text style={styles.itemDescription}>
                {item.description || "Опис відсутній"}
              </Text>

              <Text style={styles.itemCategory}>
                Категорія: {item.category}
              </Text>

              <Text style={styles.hint}>
                Натисніть для зміни стану або утримуйте для дій
              </Text>
            </Pressable>
          ))}

          {databaseReady && items.length === 0 && (
            <Text style={styles.emptyText}>Колекція поки порожня</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Зовнішні дані</Text>

          <Text style={styles.apiDescription}>
            Записи, отримані із сервера DummyJSON
          </Text>

          <Pressable
            style={styles.saveButton}
            onPress={loadRemoteItems}
            disabled={loading}
          >
            <Text style={styles.saveButtonText}>
              {loading ? "Завантаження..." : "Оновити дані"}
            </Text>
          </Pressable>

          {loading && (
            <ActivityIndicator
              size="large"
              color="#ff3333"
              style={styles.loader}
            />
          )}

          {error !== "" && <Text style={styles.errorText}>{error}</Text>}

          {!loading && !error && remoteItems.length === 0 && (
            <Text style={styles.emptyText}>Немає завантажених записів</Text>
          )}

          <FlatList
            data={remoteItems}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <View style={styles.remoteCard}>
                <Text style={styles.remoteTitle}>{item.title}</Text>

                <Text style={styles.remoteDescription}>{item.body}</Text>

                {item.tags && item.tags.length > 0 && (
                  <Text style={styles.itemCategory}>
                    Категорії: {item.tags.join(", ")}
                  </Text>
                )}

                <Pressable
                  style={styles.importButton}
                  onPress={() => handleAddRemoteItem(item)}
                  disabled={!databaseReady}
                >
                  <Text style={styles.saveButtonText}>Додати до колекції</Text>
                </Pressable>
              </View>
            )}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Робота з файлами</Text>

          <Pressable
            style={styles.saveButton}
            onPress={handleExport}
            disabled={!databaseReady}
          >
            <Text style={styles.saveButtonText}>Експортувати колекцію</Text>
          </Pressable>

          <Pressable style={styles.saveButton} onPress={handleReadFile}>
            <Text style={styles.saveButtonText}>Прочитати файл</Text>
          </Pressable>

          <Pressable style={styles.saveButton} onPress={handleDeleteFile}>
            <Text style={styles.saveButtonText}>Видалити файл</Text>
          </Pressable>

          {fileMessage !== "" && (
            <View style={styles.messageBox}>
              <Text style={styles.messageText}>{fileMessage}</Text>
            </View>
          )}

          {fileContent !== "" && (
            <View style={styles.fileContentBox}>
              <Text style={styles.fileContentText}>{fileContent}</Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#111111",
  },

  container: {
    padding: 20,
    paddingTop: 25,
    paddingBottom: 30,
  },

  title: {
    color: "#ffffff",
    fontSize: 25,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#999999",
    fontSize: 14,
    marginTop: 5,
    marginBottom: 20,
  },

  section: {
    backgroundColor: "#181818",
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#333333",
    marginBottom: 20,
  },

  sectionTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },

  subsectionTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 12,
  },

  form: {
    backgroundColor: "#1c1c1c",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#333333",
    marginBottom: 15,
  },

  formTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 12,
  },

  input: {
    backgroundColor: "#292929",
    color: "#ffffff",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#444444",
    marginBottom: 10,
    fontSize: 14,
  },

  saveButton: {
    backgroundColor: "#ff3333",
    padding: 13,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },

  saveButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
  },

  cancelButton: {
    padding: 10,
    alignItems: "center",
    marginTop: 5,
  },

  cancelButtonText: {
    color: "#aaaaaa",
    fontSize: 13,
  },

  messageBox: {
    backgroundColor: "#292929",
    borderLeftWidth: 3,
    borderLeftColor: "#ff3333",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },

  messageText: {
    color: "#ffffff",
    fontSize: 13,
  },

  errorBox: {
    backgroundColor: "#351d1d",
    borderLeftWidth: 3,
    borderLeftColor: "#ff4444",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },

  errorText: {
    color: "#ff7777",
    fontSize: 13,
    marginVertical: 8,
  },

  itemCard: {
    backgroundColor: "#1c1c1c",
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#444444",
    marginBottom: 12,
  },

  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },

  itemTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    flex: 1,
    marginRight: 10,
  },

  status: {
    fontSize: 12,
    fontWeight: "bold",
  },

  completed: {
    color: "#00cc66",
  },

  active: {
    color: "#ff5555",
  },

  itemDescription: {
    color: "#bbbbbb",
    fontSize: 13,
    marginBottom: 7,
  },

  itemCategory: {
    color: "#ff6666",
    fontSize: 12,
  },

  hint: {
    color: "#777777",
    fontSize: 10,
    marginTop: 10,
  },

  emptyText: {
    color: "#999999",
    textAlign: "center",
    marginTop: 20,
  },

  loader: {
    marginVertical: 20,
  },

  apiDescription: {
    color: "#999999",
    fontSize: 13,
    marginBottom: 10,
  },

  remoteCard: {
    backgroundColor: "#1c1c1c",
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#444444",
    marginTop: 12,
  },

  remoteTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 8,
  },

  remoteDescription: {
    color: "#bbbbbb",
    fontSize: 13,
    marginBottom: 10,
  },

  importButton: {
    backgroundColor: "#553333",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },

  fileContentBox: {
    backgroundColor: "#1c1c1c",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#444444",
    marginTop: 10,
  },

  fileContentText: {
    color: "#bbbbbb",
    fontSize: 11,
    fontFamily: "monospace",
  },
});
