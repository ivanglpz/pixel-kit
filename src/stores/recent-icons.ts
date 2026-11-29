import { isRecord } from "@/editor/document";
import { reportError } from "@/utils/report-error";

export const RECENT_ICONS_STORAGE_KEY = "pixel-kit:recent-icons:v1";
export const MAX_RECENT_ICONS = 16;

export interface RecentIcon {
  readonly catalogId: string;
  readonly name: string;
  readonly variant: string;
}

type Listener = () => void;

interface RecentIconsCell {
  raw: string | null;
  icons: readonly RecentIcon[];
  listeners: readonly Listener[];
  isMemoryOnly: boolean;
}

const NO_RECENT_ICONS: readonly RecentIcon[] = [];

function isSameIcon(a: RecentIcon, b: RecentIcon): boolean {
  return (
    a.catalogId === b.catalogId && a.name === b.name && a.variant === b.variant
  );
}

function readRecentIcon(value: unknown): RecentIcon | null {
  if (!isRecord(value)) return null;
  const { catalogId, name, variant } = value;
  if (
    typeof catalogId !== "string" ||
    typeof name !== "string" ||
    typeof variant !== "string" ||
    catalogId === "" ||
    name === ""
  ) {
    return null;
  }
  return { catalogId, name, variant };
}

export function readRecentIcons(raw: string | null): readonly RecentIcon[] {
  if (raw === null) return NO_RECENT_ICONS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return NO_RECENT_ICONS;
    return parsed
      .flatMap((value: unknown) => {
        const icon = readRecentIcon(value);
        return icon === null ? [] : [icon];
      })
      .slice(0, MAX_RECENT_ICONS);
  } catch {
    return NO_RECENT_ICONS;
  }
}

export function pushRecentIcon(
  list: readonly RecentIcon[],
  icon: RecentIcon,
): readonly RecentIcon[] {
  return [icon, ...list.filter((entry) => !isSameIcon(entry, icon))].slice(
    0,
    MAX_RECENT_ICONS,
  );
}

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(RECENT_ICONS_STORAGE_KEY);
  } catch {
    return null;
  }
}

const cell: RecentIconsCell = {
  raw: null,
  icons: NO_RECENT_ICONS,
  listeners: [],
  isMemoryOnly: false,
};

function notify() {
  cell.listeners.forEach((listener) => listener());
}

function getSnapshot(): readonly RecentIcon[] {
  if (cell.isMemoryOnly) return cell.icons;
  const raw = readStorage();
  if (raw === cell.raw) return cell.icons;
  cell.raw = raw;
  cell.icons = readRecentIcons(raw);
  return cell.icons;
}

function getServerSnapshot(): readonly RecentIcon[] {
  return NO_RECENT_ICONS;
}

function writeStorage(raw: string | null): boolean {
  try {
    if (raw === null) {
      window.localStorage.removeItem(RECENT_ICONS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(RECENT_ICONS_STORAGE_KEY, raw);
    }
    return true;
  } catch (error) {
    reportError("The recent icons couldn't be saved", error);
    return false;
  }
}

function write(icons: readonly RecentIcon[]) {
  const raw = icons.length === 0 ? null : JSON.stringify(icons);
  const isSaved = !cell.isMemoryOnly && writeStorage(raw);
  cell.isMemoryOnly = !isSaved;
  cell.raw = raw;
  cell.icons = icons;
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

function push(icon: RecentIcon) {
  write(pushRecentIcon(getSnapshot(), icon));
}

function clear() {
  write(NO_RECENT_ICONS);
}

export const recentIconsStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  push,
  clear,
};
