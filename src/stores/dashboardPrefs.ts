import { toast } from "sonner";

import { isRecord } from "@/editor/core/schema";
import type { ProjectSort, ProjectsViewMode } from "@/utils/projectList";

const PREFS_STORAGE_KEY = "dashboard_prefs";

export interface DashboardPrefs {
  readonly sort: ProjectSort;
  readonly view: ProjectsViewMode;
}

type Listener = () => void;

interface PrefsCell {
  raw: string | null;
  prefs: DashboardPrefs;
  listeners: readonly Listener[];
}

const DEFAULT_PREFS: DashboardPrefs = { sort: "edited", view: "grid" };

function isSort(value: unknown): value is ProjectSort {
  return (
    value === "edited" ||
    value === "name-asc" ||
    value === "name-desc" ||
    value === "created"
  );
}

function isView(value: unknown): value is ProjectsViewMode {
  return value === "grid" || value === "list";
}

function parsePrefs(raw: string | null): DashboardPrefs {
  if (raw === null) return DEFAULT_PREFS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !isSort(parsed.sort) || !isView(parsed.view)) {
      return DEFAULT_PREFS;
    }
    return { sort: parsed.sort, view: parsed.view };
  } catch {
    return DEFAULT_PREFS;
  }
}

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(PREFS_STORAGE_KEY);
  } catch {
    return null;
  }
}

// Único punto mutable del módulo: el último JSON leído, sus preferencias y los oyentes.
const cell: PrefsCell = { raw: null, prefs: DEFAULT_PREFS, listeners: [] };

function notify() {
  cell.listeners.forEach((listener) => listener());
}

function getSnapshot(): DashboardPrefs {
  const raw = readStorage();
  if (raw === cell.raw) return cell.prefs;
  cell.raw = raw;
  cell.prefs = parsePrefs(raw);
  return cell.prefs;
}

function getServerSnapshot(): DashboardPrefs {
  return DEFAULT_PREFS;
}

function write(prefs: DashboardPrefs) {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    toast.error("Couldn't save your view preferences");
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

function setSort(sort: ProjectSort) {
  write({ ...getSnapshot(), sort });
}

function setView(view: ProjectsViewMode) {
  write({ ...getSnapshot(), view });
}

export const dashboardPrefsStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  setSort,
  setView,
};
