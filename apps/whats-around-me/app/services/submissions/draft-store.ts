import type { SubmissionDraft } from "../../models/submission-draft";

const DATABASE = "event-draft";
const STORE = "drafts";
/** One draft at a time in a browser: a new one takes the place of the old one. */
const KEY = "current";
/** After this long it is about an event that has probably gone by. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * The event half written, kept in this browser only (IndexedDB: unlike localStorage it holds pictures). Nothing reaches
 * the server before "Send".
 */
export const draftStore = {
  async find(owner: string): Promise<SubmissionDraft | null> {
    const draft = await run<SubmissionDraft | undefined>("readonly", (store) => store.get(KEY));
    if (!draft || draft.owner !== owner) return null;
    if (Date.now() - draft.savedAt < MAX_AGE_MS) return draft;
    await this.clear();
    return null;
  },
  /** Fails when the browser refuses to keep it (no room, some private windows). */
  async save(draft: SubmissionDraft): Promise<void> {
    await run("readwrite", (store) => store.put(draft, KEY));
  },
  async clear(): Promise<void> {
    await run("readwrite", (store) => store.delete(KEY));
  },
};

async function run<T>(mode: IDBTransactionMode, ask: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((done, fail) => {
      const transaction = database.transaction(STORE, mode);
      const request = ask(transaction.objectStore(STORE));
      transaction.oncomplete = () => done(request.result as T);
      transaction.onerror = transaction.onabort = () => fail(transaction.error);
    });
  } finally {
    database.close();
  }
}

function open(): Promise<IDBDatabase> {
  return new Promise((done, fail) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });
}
