import type { IProject } from "@/db/ports/records";
import { isRecord } from "@/editor/document";
import { createLocalStorageCell } from "@/lib/local-storage-cell";

const TABS_STORAGE_KEY = "tabs_app";

export interface ProjectTab
  extends Pick<IProject, "_id" | "isPublic" | "mode"> {
  readonly userId: string;
}

const NO_TABS: readonly ProjectTab[] = [];

function parseTab(value: unknown): ProjectTab | null {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.userId !== "string" ||
    value.mode !== "DESIGN_MODE"
  ) {
    return null;
  }
  return {
    _id: value._id,
    userId: value.userId,
    isPublic: value.isPublic === true,
    mode: value.mode,
  };
}

function parseTabs(raw: string | null): readonly ProjectTab[] {
  if (raw === null) return NO_TABS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return NO_TABS;
    return parsed.flatMap((value) => {
      const tab = parseTab(value);
      return tab === null ? [] : [tab];
    });
  } catch {
    return NO_TABS;
  }
}

function toTab(project: IProject, userId: string): ProjectTab {
  return {
    _id: project._id,
    isPublic: project.isPublic === true,
    mode: project.mode,
    userId,
  };
}

const cell = createLocalStorageCell({
  key: TABS_STORAGE_KEY,
  parse: parseTabs,
  serverSnapshot: NO_TABS,
  saveError: { kind: "report", message: "The open tabs couldn't be saved" },
});

function write(tabs: readonly ProjectTab[]) {
  cell.write(JSON.stringify(tabs));
}

function add(project: IProject, userId: string) {
  const tabs = cell.getSnapshot();
  if (tabs.some((tab) => tab._id === project._id)) return;
  write([...tabs, toTab(project, userId)]);
}

function remove(projectId: string) {
  write(cell.getSnapshot().filter((tab) => tab._id !== projectId));
}

export const tabsStore = {
  subscribe: cell.subscribe,
  getSnapshot: cell.getSnapshot,
  getServerSnapshot: cell.getServerSnapshot,
  add,
  remove,
};
