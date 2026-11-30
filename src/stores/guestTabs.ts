import { createLocalStorageCell } from "@/lib/local-storage-cell";

const GUEST_TABS_STORAGE_KEY = "guest_tabs";

const NO_TABS: readonly string[] = [];

function parseTabs(raw: string | null): readonly string[] {
  if (raw === null) return NO_TABS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return NO_TABS;
    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return NO_TABS;
  }
}

const cell = createLocalStorageCell({
  key: GUEST_TABS_STORAGE_KEY,
  parse: parseTabs,
  serverSnapshot: NO_TABS,
  saveError: {
    kind: "report",
    message: "The open guest tabs couldn't be saved",
  },
});

function write(tabs: readonly string[]) {
  if (tabs === cell.getSnapshot()) return;
  cell.write(JSON.stringify(tabs));
}

export const guestTabsStore = {
  subscribe: cell.subscribe,
  getSnapshot: cell.getSnapshot,
  getServerSnapshot: cell.getServerSnapshot,
  write,
};
