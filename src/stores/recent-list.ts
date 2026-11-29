import { reportError } from "@/utils/report-error";

export interface RecentListConfig<Item> {
  readonly storageKey: string;
  readonly max: number;
  readonly saveErrorMessage: string;
  readonly readItem: (value: unknown) => Item | null;
  readonly isSame: (left: Item, right: Item) => boolean;
}

export interface RecentListStore<Item> {
  readonly subscribe: (listener: Listener) => () => void;
  readonly getSnapshot: () => readonly Item[];
  readonly getServerSnapshot: () => readonly Item[];
  readonly push: (item: Item) => void;
  readonly clear: () => void;
}

type Listener = () => void;

interface RecentListCell<Item> {
  raw: string | null;
  items: readonly Item[];
  listeners: readonly Listener[];
  isMemoryOnly: boolean;
}

const NO_ITEMS: readonly never[] = [];

export function readRecentList<Item>(
  config: RecentListConfig<Item>,
  raw: string | null,
): readonly Item[] {
  if (raw === null) return NO_ITEMS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return NO_ITEMS;
    return parsed
      .flatMap((value: unknown) => {
        const item = config.readItem(value);
        return item === null ? [] : [item];
      })
      .slice(0, config.max);
  } catch {
    return NO_ITEMS;
  }
}

export function pushRecentItem<Item>(
  config: RecentListConfig<Item>,
  list: readonly Item[],
  item: Item,
): readonly Item[] {
  return [item, ...list.filter((entry) => !config.isSame(entry, item))].slice(
    0,
    config.max,
  );
}

function readStorage(storageKey: string): string | null {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function writeStorage<Item>(
  config: RecentListConfig<Item>,
  raw: string | null,
): boolean {
  try {
    if (raw === null) {
      window.localStorage.removeItem(config.storageKey);
    } else {
      window.localStorage.setItem(config.storageKey, raw);
    }
    return true;
  } catch (error) {
    reportError(config.saveErrorMessage, error);
    return false;
  }
}

function getServerSnapshot(): readonly never[] {
  return NO_ITEMS;
}

export function createRecentListStore<Item>(
  config: RecentListConfig<Item>,
): RecentListStore<Item> {
  const cell: RecentListCell<Item> = {
    raw: null,
    items: NO_ITEMS,
    listeners: [],
    isMemoryOnly: false,
  };

  const getSnapshot = (): readonly Item[] => {
    if (cell.isMemoryOnly) return cell.items;
    const raw = readStorage(config.storageKey);
    if (raw === cell.raw) return cell.items;
    cell.raw = raw;
    cell.items = readRecentList(config, raw);
    return cell.items;
  };

  const write = (items: readonly Item[]) => {
    const raw = items.length === 0 ? null : JSON.stringify(items);
    const isSaved = !cell.isMemoryOnly && writeStorage(config, raw);
    cell.isMemoryOnly = !isSaved;
    cell.raw = raw;
    cell.items = items;
    cell.listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: Listener): (() => void) => {
    cell.listeners = [...cell.listeners, listener];
    window.addEventListener("storage", listener);
    return () => {
      cell.listeners = cell.listeners.filter(
        (candidate) => candidate !== listener,
      );
      window.removeEventListener("storage", listener);
    };
  };

  return {
    subscribe,
    getSnapshot,
    getServerSnapshot,
    push: (item) => write(pushRecentItem(config, getSnapshot(), item)),
    clear: () => write(NO_ITEMS),
  };
}
