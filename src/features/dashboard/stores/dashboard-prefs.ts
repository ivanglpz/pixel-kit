import { isRecord } from "@/editor/document";
import { createLocalStorageCell } from "@/lib/local-storage-cell";
import type {
  ProjectSort,
  ProjectsViewMode,
} from "@/features/dashboard/utils/project-list";

const PREFS_STORAGE_KEY = "dashboard_prefs";

export interface DashboardPrefs {
  readonly sort: ProjectSort;
  readonly view: ProjectsViewMode;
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

const cell = createLocalStorageCell({
  key: PREFS_STORAGE_KEY,
  parse: parsePrefs,
  serverSnapshot: DEFAULT_PREFS,
  saveError: { kind: "silent" },
});

function write(prefs: DashboardPrefs): boolean {
  return cell.write(JSON.stringify(prefs));
}

function setSort(sort: ProjectSort): boolean {
  return write({ ...cell.getSnapshot(), sort });
}

function setView(view: ProjectsViewMode): boolean {
  return write({ ...cell.getSnapshot(), view });
}

export const dashboardPrefsStore = {
  subscribe: cell.subscribe,
  getSnapshot: cell.getSnapshot,
  getServerSnapshot: cell.getServerSnapshot,
  setSort,
  setView,
};
