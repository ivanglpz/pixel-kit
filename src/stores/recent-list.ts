import { createLocalStorageCell } from "@/lib/local-storage-cell";
import type { ExternalStore } from "@/lib/store";

export interface RecentListConfig<Item> {
  readonly storageKey: string;
  readonly max: number;
  readonly saveErrorMessage: string;
  readonly readItem: (value: unknown) => Item | null;
  readonly isSame: (left: Item, right: Item) => boolean;
}

export interface RecentListStore<Item> extends ExternalStore<readonly Item[]> {
  readonly push: (item: Item) => void;
  readonly clear: () => void;
}

interface MemoryFallback<Item> {
  readonly items: readonly Item[] | null;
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

export function createRecentListStore<Item>(
  config: RecentListConfig<Item>,
): RecentListStore<Item> {
  const storage = createLocalStorageCell<readonly Item[]>({
    key: config.storageKey,
    parse: (raw) => readRecentList(config, raw),
    serverSnapshot: NO_ITEMS,
    saveError: { kind: "report", message: config.saveErrorMessage },
  });
  const memory: { current: MemoryFallback<Item> } = {
    current: { items: null },
  };

  const getSnapshot = (): readonly Item[] =>
    memory.current.items ?? storage.getSnapshot();

  const write = (items: readonly Item[]) => {
    const raw = items.length === 0 ? null : JSON.stringify(items);
    if (memory.current.items === null && storage.write(raw)) return;
    memory.current = { items };
    storage.notify();
  };

  return {
    subscribe: storage.subscribe,
    getSnapshot,
    getServerSnapshot: storage.getServerSnapshot,
    push: (item) => write(pushRecentItem(config, getSnapshot(), item)),
    clear: () => write(NO_ITEMS),
  };
}
