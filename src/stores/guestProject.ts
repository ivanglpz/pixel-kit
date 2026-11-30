const DB_NAME = "pixel-kit";
const DB_VERSION = 1;
const STORE_NAME = "guest-project";
const RECORD_KEY = "current";
const QUOTA_ERROR_NAME = "QuotaExceededError";

export type GuestStorageLoad =
  | { readonly kind: "ok"; readonly value: unknown }
  | { readonly kind: "unavailable"; readonly value: unknown };

export type GuestStorageWrite =
  | { readonly kind: "ok" }
  | { readonly kind: "unavailable" }
  | { readonly kind: "quota" };

interface GuestStorageCell {
  database: Promise<IDBDatabase | null> | null;
  memory: unknown;
}

const cell: GuestStorageCell = { database: null, memory: null };

const WRITE_OK: GuestStorageWrite = { kind: "ok" };
const WRITE_UNAVAILABLE: GuestStorageWrite = { kind: "unavailable" };
const WRITE_QUOTA: GuestStorageWrite = { kind: "quota" };

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE_NAME)) {
          request.result.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function getDatabase(): Promise<IDBDatabase | null> {
  if (cell.database === null) cell.database = openDatabase();
  return cell.database;
}

function classifyWriteError(error: DOMException | null): GuestStorageWrite {
  return error !== null && error.name === QUOTA_ERROR_NAME
    ? WRITE_QUOTA
    : WRITE_UNAVAILABLE;
}

function runWrite(
  database: IDBDatabase,
  write: (store: IDBObjectStore) => void,
): Promise<GuestStorageWrite> {
  return new Promise((resolve) => {
    try {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.oncomplete = () => resolve(WRITE_OK);
      transaction.onabort = () =>
        resolve(classifyWriteError(transaction.error));
      write(transaction.objectStore(STORE_NAME));
    } catch (error) {
      resolve(
        error instanceof DOMException
          ? classifyWriteError(error)
          : WRITE_UNAVAILABLE,
      );
    }
  });
}

function runRead(database: IDBDatabase): Promise<GuestStorageLoad> {
  return new Promise((resolve) => {
    try {
      const request = database
        .transaction(STORE_NAME, "readonly")
        .objectStore(STORE_NAME)
        .get(RECORD_KEY);
      request.onsuccess = () => resolve({ kind: "ok", value: request.result });
      request.onerror = () =>
        resolve({ kind: "unavailable", value: cell.memory });
    } catch {
      resolve({ kind: "unavailable", value: cell.memory });
    }
  });
}

async function load(): Promise<GuestStorageLoad> {
  const database = await getDatabase();
  if (database === null) return { kind: "unavailable", value: cell.memory };
  return runRead(database);
}

async function save(value: unknown): Promise<GuestStorageWrite> {
  cell.memory = value;
  const database = await getDatabase();
  if (database === null) return WRITE_UNAVAILABLE;
  return runWrite(database, (store) => store.put(value, RECORD_KEY));
}

async function remove(): Promise<GuestStorageWrite> {
  cell.memory = null;
  const database = await getDatabase();
  if (database === null) return WRITE_UNAVAILABLE;
  return runWrite(database, (store) => store.delete(RECORD_KEY));
}

export const guestProjectStorage = { load, save, remove };
