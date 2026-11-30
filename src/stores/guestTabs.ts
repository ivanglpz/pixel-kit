import { reportError } from "@/utils/report-error";

const GUEST_TABS_STORAGE_KEY = "guest_tabs";

type Listener = () => void;

interface GuestTabsCell {
  raw: string | null;
  tabs: readonly string[];
  listeners: readonly Listener[];
}

const NO_TABS: readonly string[] = [];

const cell: GuestTabsCell = { raw: null, tabs: NO_TABS, listeners: [] };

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

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(GUEST_TABS_STORAGE_KEY);
  } catch {
    return null;
  }
}

function notify() {
  cell.listeners.forEach((listener) => listener());
}

function getSnapshot(): readonly string[] {
  const raw = readStorage();
  if (raw === cell.raw) return cell.tabs;
  cell.raw = raw;
  cell.tabs = parseTabs(raw);
  return cell.tabs;
}

function getServerSnapshot(): readonly string[] {
  return NO_TABS;
}

function write(tabs: readonly string[]) {
  if (tabs === getSnapshot()) return;
  try {
    window.localStorage.setItem(GUEST_TABS_STORAGE_KEY, JSON.stringify(tabs));
  } catch (error) {
    reportError("The open guest tabs couldn't be saved", error);
    return;
  }
  notify();
}

function subscribe(listener: Listener): () => void {
  cell.listeners = [...cell.listeners, listener];
  window.addEventListener("storage", listener);
  return () => {
    cell.listeners = cell.listeners.filter(
      (candidate) => candidate !== listener,
    );
    window.removeEventListener("storage", listener);
  };
}

export const guestTabsStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  write,
};
