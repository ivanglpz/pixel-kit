import {
  applyDocumentToRecord,
  isGuestRecordEnvelope,
  renameGuestRecord,
  type GuestRecord,
  type SerializedProject,
} from "@/editor/guestRecords";
import { planLegacyGuestMigration } from "./guestProjectsMigration";

const DB_NAME = "pixel-kit";
const DB_VERSION = 2;
const STORE_NAME = "guest-projects";
const LEGACY_STORE_NAME = "guest-project";
const LEGACY_RECORD_KEY = "current";
const QUOTA_ERROR_NAME = "QuotaExceededError";

export type GuestStorageKind = "ok" | "unavailable";

export interface GuestStorageList {
  readonly kind: GuestStorageKind;
  readonly values: readonly unknown[];
}

export interface GuestStorageRead {
  readonly kind: GuestStorageKind;
  readonly value: unknown;
}

export type GuestStorageWrite =
  | { readonly kind: "ok" }
  | { readonly kind: "unavailable" }
  | { readonly kind: "quota" }
  | { readonly kind: "failed" }
  | { readonly kind: "missing" };

type Listener = () => void;

type RecordChange = (record: GuestRecord) => GuestRecord;

interface GuestStorageCell {
  database: Promise<IDBDatabase | null> | null;
  memory: ReadonlyMap<string, GuestRecord>;
  listeners: readonly Listener[];
}

const cell: GuestStorageCell = {
  database: null,
  memory: new Map(),
  listeners: [],
};

const WRITE_OK: GuestStorageWrite = { kind: "ok" };
const WRITE_UNAVAILABLE: GuestStorageWrite = { kind: "unavailable" };
const WRITE_QUOTA: GuestStorageWrite = { kind: "quota" };
const WRITE_FAILED: GuestStorageWrite = { kind: "failed" };
const WRITE_MISSING: GuestStorageWrite = { kind: "missing" };

function notify() {
  cell.listeners.forEach((listener) => listener());
}

function setMemory(id: string, record: GuestRecord) {
  cell.memory = new Map([...cell.memory, [id, record]]);
}

function deleteMemory(id: string) {
  cell.memory = new Map([...cell.memory].filter(([key]) => key !== id));
}

function migrateLegacyStore(
  database: IDBDatabase,
  transaction: IDBTransaction,
) {
  if (!database.objectStoreNames.contains(LEGACY_STORE_NAME)) return;
  const read = transaction
    .objectStore(LEGACY_STORE_NAME)
    .get(LEGACY_RECORD_KEY);
  read.onsuccess = () => {
    const plan = planLegacyGuestMigration(read.result);
    if (plan.kind === "move") {
      transaction.objectStore(STORE_NAME).put(plan.value, plan.key);
    }
    database.deleteObjectStore(LEGACY_STORE_NAME);
  };
}

function upgradeDatabase(request: IDBOpenDBRequest, oldVersion: number) {
  const database = request.result;
  const transaction = request.transaction;
  if (!database.objectStoreNames.contains(STORE_NAME)) {
    database.createObjectStore(STORE_NAME);
  }
  if (oldVersion < DB_VERSION && transaction !== null) {
    migrateLegacyStore(database, transaction);
  }
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) =>
        upgradeDatabase(request, event.oldVersion);
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => {
          database.close();
          cell.database = null;
        };
        resolve(database);
      };
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function getDatabase(): Promise<IDBDatabase | null> {
  if (cell.database === null) {
    cell.database = openDatabase().then((database) => {
      if (database === null) cell.database = null;
      return database;
    });
  }
  return cell.database;
}

function classifyWriteError(error: DOMException | null): GuestStorageWrite {
  return error !== null && error.name === QUOTA_ERROR_NAME
    ? WRITE_QUOTA
    : WRITE_FAILED;
}

function classifyThrown(error: unknown): GuestStorageWrite {
  return error instanceof DOMException
    ? classifyWriteError(error)
    : WRITE_FAILED;
}

function memoryList(): GuestStorageList {
  return { kind: "unavailable", values: [...cell.memory.values()] };
}

function memoryRead(id: string): GuestStorageRead {
  return { kind: "unavailable", value: cell.memory.get(id) ?? null };
}

function mergeWithMemory(
  keys: readonly IDBValidKey[],
  values: readonly unknown[],
): readonly unknown[] {
  const stored = values.filter((_, index) => {
    const key = keys[index];
    return typeof key !== "string" || !cell.memory.has(key);
  });
  return [...stored, ...cell.memory.values()];
}

function readAll(database: IDBDatabase): Promise<GuestStorageList> {
  return new Promise((resolve) => {
    try {
      const store = database
        .transaction(STORE_NAME, "readonly")
        .objectStore(STORE_NAME);
      const keys = store.getAllKeys();
      const values = store.getAll();
      values.onsuccess = () =>
        resolve({
          kind: "ok",
          values: mergeWithMemory(keys.result, values.result),
        });
      values.onerror = () => resolve(memoryList());
    } catch {
      resolve(memoryList());
    }
  });
}

function readOne(database: IDBDatabase, id: string): Promise<GuestStorageRead> {
  return new Promise((resolve) => {
    try {
      const request = database
        .transaction(STORE_NAME, "readonly")
        .objectStore(STORE_NAME)
        .get(id);
      request.onsuccess = () =>
        resolve({
          kind: "ok",
          value: cell.memory.get(id) ?? request.result ?? null,
        });
      request.onerror = () => resolve(memoryRead(id));
    } catch {
      resolve(memoryRead(id));
    }
  });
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
      resolve(classifyThrown(error));
    }
  });
}

function runUpdate(
  database: IDBDatabase,
  id: string,
  change: RecordChange,
): Promise<GuestStorageWrite> {
  return new Promise((resolve) => {
    try {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);
      request.onsuccess = () => {
        const stored: unknown = request.result;
        const base = isGuestRecordEnvelope(stored)
          ? stored
          : (cell.memory.get(id) ?? null);
        if (base === null) {
          resolve(WRITE_MISSING);
          return;
        }
        const next = change(base);
        setMemory(id, next);
        store.put(next, id);
      };
      transaction.oncomplete = () => {
        deleteMemory(id);
        resolve(WRITE_OK);
      };
      transaction.onabort = () =>
        resolve(classifyWriteError(transaction.error));
    } catch (error) {
      resolve(classifyThrown(error));
    }
  });
}

async function list(): Promise<GuestStorageList> {
  const database = await getDatabase();
  if (database === null) return memoryList();
  return readAll(database);
}

async function get(id: string): Promise<GuestStorageRead> {
  const database = await getDatabase();
  if (database === null) return memoryRead(id);
  return readOne(database, id);
}

async function create(record: GuestRecord): Promise<GuestStorageWrite> {
  setMemory(record.importId, record);
  const database = await getDatabase();
  const written =
    database === null
      ? WRITE_UNAVAILABLE
      : await runWrite(database, (store) => store.put(record, record.importId));
  if (written.kind === "ok") deleteMemory(record.importId);
  notify();
  return written;
}

async function update(
  id: string,
  change: RecordChange,
): Promise<GuestStorageWrite> {
  const database = await getDatabase();
  if (database === null) {
    const current = cell.memory.get(id);
    if (current === undefined) return WRITE_MISSING;
    setMemory(id, change(current));
    notify();
    return WRITE_UNAVAILABLE;
  }
  const written = await runUpdate(database, id, change);
  if (written.kind !== "missing") notify();
  return written;
}

function saveDocument(
  id: string,
  document: SerializedProject,
  now: number,
): Promise<GuestStorageWrite> {
  return update(id, (record) => applyDocumentToRecord(record, document, now));
}

function rename(id: string, name: string): Promise<GuestStorageWrite> {
  return update(id, (record) => renameGuestRecord(record, name));
}

async function remove(id: string): Promise<GuestStorageWrite> {
  deleteMemory(id);
  const database = await getDatabase();
  const written =
    database === null
      ? WRITE_UNAVAILABLE
      : await runWrite(database, (store) => store.delete(id));
  notify();
  return written;
}

function subscribe(listener: Listener): () => void {
  cell.listeners = [...cell.listeners, listener];
  return () => {
    cell.listeners = cell.listeners.filter(
      (candidate) => candidate !== listener,
    );
  };
}

export const guestProjectsStore = {
  list,
  get,
  create,
  saveDocument,
  rename,
  remove,
  subscribe,
};
