import { reportError } from "@/utils/report-error";
import { createListeners, type ExternalStore } from "./store";

export type SaveErrorPolicy =
  | { readonly kind: "report"; readonly message: string }
  | { readonly kind: "silent" };

export interface LocalStorageCellConfig<Value> {
  readonly key: string;
  readonly parse: (raw: string | null) => Value;
  readonly serverSnapshot: Value;
  readonly saveError: SaveErrorPolicy;
}

export interface LocalStorageCell<Value> extends ExternalStore<Value> {
  readonly write: (raw: string | null) => boolean;
  readonly notify: () => void;
}

interface SnapshotCache<Value> {
  readonly raw: string | null;
  readonly value: Value;
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, raw: string | null) {
  if (raw === null) {
    window.localStorage.removeItem(key);
  } else {
    window.localStorage.setItem(key, raw);
  }
}

export function createLocalStorageCell<Value>(
  config: LocalStorageCellConfig<Value>,
): LocalStorageCell<Value> {
  const listeners = createListeners({ storageEvents: true });
  const cache: { current: SnapshotCache<Value> } = {
    current: { raw: null, value: config.parse(null) },
  };

  const getSnapshot = (): Value => {
    const raw = readStorage(config.key);
    if (raw === cache.current.raw) return cache.current.value;
    const value = config.parse(raw);
    cache.current = { raw, value };
    return value;
  };

  const write = (raw: string | null): boolean => {
    try {
      writeStorage(config.key, raw);
    } catch (error) {
      if (config.saveError.kind === "report") {
        reportError(config.saveError.message, error);
      }
      return false;
    }
    listeners.notify();
    return true;
  };

  return {
    subscribe: listeners.subscribe,
    getSnapshot,
    getServerSnapshot: () => config.serverSnapshot,
    write,
    notify: listeners.notify,
  };
}
