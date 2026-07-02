import {
  CreateVocabularyEntryInput,
  UpdateVocabularyEntryInput,
  VocabularyEntry,
  VocabularyEntryType,
  createVocabularyEntry,
  inferEntryType,
  normalizeLookupText,
  normalizeTags
} from "../core/models";

const DEFAULT_DB_NAME = "vocablibrary";
const DB_VERSION = 1;
const ENTRY_STORE = "entries";

export interface ListEntriesOptions {
  query?: string;
  type?: VocabularyEntryType | "all";
  limit?: number;
}

export interface SaveEntryResult {
  entry: VocabularyEntry;
  mode: "created" | "updated";
}

export class VocabularyRepository {
  private dbPromise?: Promise<IDBDatabase>;

  constructor(private readonly dbName = DEFAULT_DB_NAME, private readonly idbFactory: IDBFactory = indexedDB) {}

  async create(input: CreateVocabularyEntryInput): Promise<VocabularyEntry> {
    const entry = createVocabularyEntry(input);
    await this.put(entry);
    return entry;
  }

  async save(input: CreateVocabularyEntryInput): Promise<SaveEntryResult> {
    if (input.id) {
      const existingById = await this.get(input.id);
      if (existingById) {
        const entry = await this.update(existingById.id, input);
        return { entry, mode: "updated" };
      }
    }

    const duplicate = await this.findDuplicate(input.text, input.targetLang ?? "tr");
    if (duplicate) {
      const entry = await this.update(duplicate.id, input);
      return { entry, mode: "updated" };
    }

    const entry = await this.create(input);
    return { entry, mode: "created" };
  }

  async put(entry: VocabularyEntry): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction(ENTRY_STORE, "readwrite");
    tx.objectStore(ENTRY_STORE).put(entry);
    await waitForTransaction(tx);
  }

  async get(id: string): Promise<VocabularyEntry | undefined> {
    const db = await this.openDb();
    const tx = db.transaction(ENTRY_STORE, "readonly");
    const entry = await requestToPromise<VocabularyEntry | undefined>(tx.objectStore(ENTRY_STORE).get(id));
    await waitForTransaction(tx);
    return entry;
  }

  async update(id: string, patch: UpdateVocabularyEntryInput): Promise<VocabularyEntry> {
    const existing = await this.get(id);
    if (!existing) {
      throw new Error(`Vocabulary entry not found: ${id}`);
    }

    const { id: _ignoredId, ...safePatch } = patch as UpdateVocabularyEntryInput & { id?: string };
    const text = safePatch.text?.trim() || existing.text;
    const updated: VocabularyEntry = {
      ...existing,
      ...safePatch,
      text,
      translation: safePatch.translation?.trim() ?? existing.translation,
      sourceLang: safePatch.sourceLang?.trim() || existing.sourceLang,
      targetLang: safePatch.targetLang?.trim() || existing.targetLang,
      sourceUrl: safePatch.sourceUrl?.trim() ?? existing.sourceUrl,
      pageTitle: safePatch.pageTitle?.trim() ?? existing.pageTitle,
      type: safePatch.type ?? existing.type ?? inferEntryType(text),
      notes: safePatch.notes?.trim() ?? existing.notes,
      tags: safePatch.tags ? normalizeTags(safePatch.tags) : existing.tags,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString()
    };

    await this.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction(ENTRY_STORE, "readwrite");
    tx.objectStore(ENTRY_STORE).delete(id);
    await waitForTransaction(tx);
  }

  async clear(): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction(ENTRY_STORE, "readwrite");
    tx.objectStore(ENTRY_STORE).clear();
    await waitForTransaction(tx);
  }

  async list(options: ListEntriesOptions = {}): Promise<VocabularyEntry[]> {
    const db = await this.openDb();
    const tx = db.transaction(ENTRY_STORE, "readonly");
    const entries = await requestToPromise<VocabularyEntry[]>(tx.objectStore(ENTRY_STORE).getAll());
    await waitForTransaction(tx);

    const query = normalizeLookupText(options.query ?? "");
    const filtered = entries
      .filter((entry) => options.type === undefined || options.type === "all" || entry.type === options.type)
      .filter((entry) => {
        if (!query) {
          return true;
        }

        return normalizeLookupText(`${entry.text} ${entry.translation} ${entry.notes} ${entry.tags.join(" ")}`).includes(query);
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return typeof options.limit === "number" ? filtered.slice(0, options.limit) : filtered;
  }

  async findDuplicate(text: string, targetLang: string): Promise<VocabularyEntry | undefined> {
    const normalizedText = normalizeLookupText(text);
    const normalizedTarget = targetLang.trim().toLocaleLowerCase();
    const entries = await this.list();

    return entries.find(
      (entry) => normalizeLookupText(entry.text) === normalizedText && entry.targetLang.toLocaleLowerCase() === normalizedTarget
    );
  }

  private async openDb(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const request = this.idbFactory.open(this.dbName, DB_VERSION);

        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(ENTRY_STORE)) {
            const store = db.createObjectStore(ENTRY_STORE, { keyPath: "id" });
            store.createIndex("createdAt", "createdAt");
            store.createIndex("updatedAt", "updatedAt");
            store.createIndex("type", "type");
            store.createIndex("targetLang", "targetLang");
          }
        };

        request.onerror = () => reject(request.error ?? new Error("IndexedDB could not be opened."));
        request.onsuccess = () => resolve(request.result);
      });
    }

    return this.dbPromise;
  }
}

function requestToPromise<T>(request: IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed."));
    request.onsuccess = () => resolve(request.result as T);
  });
}

function waitForTransaction(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB transaction failed."));
    transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB transaction aborted."));
  });
}
