import type { SubmissionDraft } from "../../models/submission-draft";

const DATABASE = "event-draft";
const STORE = "drafts";
/** One draft at a time in a browser: a new one takes the place of the old one. */
const KEY = "current";
/** After this long it is about an event that has probably gone by. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * A picture as it is kept: its content, not the file. Safari can keep a file but then fails to send it once it is read
 * back ("Load failed"), so a new file is made from the content every time.
 */
interface KeptPicture {
  name: string;
  type: string;
  bytes: ArrayBuffer;
}
/** Before 2026-12-31 the files themselves were kept. */
type KeptDraft = Omit<SubmissionDraft, "files"> & { files: (KeptPicture | File)[] };

/** Each file is read once, not at every save. */
const contents = new WeakMap<File, Promise<KeptPicture>>();

/**
 * The event half written, kept in this browser only (IndexedDB: unlike localStorage it holds pictures). Nothing reaches
 * the server before "Send".
 */
export const draftStore = {
  async find(owner: string): Promise<SubmissionDraft | null> {
    const draft = await run<KeptDraft | undefined>("readonly", (store) => store.get(KEY));
    if (!draft || draft.owner !== owner) return null;
    if (Date.now() - draft.savedAt < MAX_AGE_MS) return { ...draft, files: await openPictures(draft.files) };
    await this.clear();
    return null;
  },
  /** Fails when the browser refuses to keep it (no room, some private windows). */
  async save(draft: SubmissionDraft): Promise<void> {
    const kept: KeptDraft = { ...draft, files: await Promise.all(draft.files.map(contentOf)) };
    await run("readwrite", (store) => store.put(kept, KEY));
  },
  async clear(): Promise<void> {
    await run("readwrite", (store) => store.delete(KEY));
  },
};

function contentOf(file: File): Promise<KeptPicture> {
  const known = contents.get(file);
  if (known) return known;
  const reading = file.arrayBuffer().then((bytes) => ({ name: file.name, type: file.type, bytes }));
  contents.set(file, reading);
  return reading;
}

/** One that can no longer be read is left out: the rest of the draft is still good. */
async function openPictures(kept: KeptDraft["files"]): Promise<File[]> {
  const read = await Promise.allSettled(kept.map((picture) => (picture instanceof File ? contentOf(picture) : picture)));
  return read.flatMap((one) => (one.status === "fulfilled" ? [new File([one.value.bytes], one.value.name, { type: one.value.type })] : []));
}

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
