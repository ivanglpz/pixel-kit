import type { IProject } from "@/db/schemas/types";
import { isRecord } from "@/editor/core/schema";

const TABS_STORAGE_KEY = "tabs_app";

export interface ProjectTab
  extends Pick<IProject, "_id" | "isPublic" | "mode"> {
  readonly userId: string;
}

type Listener = () => void;

interface TabsCell {
  raw: string | null;
  tabs: readonly ProjectTab[];
  listeners: readonly Listener[];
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

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(TABS_STORAGE_KEY);
  } catch {
    return null;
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

// Único punto mutable del módulo: el último JSON leído, sus pestañas y los oyentes.
const cell: TabsCell = { raw: null, tabs: NO_TABS, listeners: [] };

function notify() {
  cell.listeners.forEach((listener) => listener());
}

function getSnapshot(): readonly ProjectTab[] {
  const raw = readStorage();
  if (raw === cell.raw) return cell.tabs;
  cell.raw = raw;
  cell.tabs = parseTabs(raw);
  return cell.tabs;
}

function getServerSnapshot(): readonly ProjectTab[] {
  return NO_TABS;
}

function write(tabs: readonly ProjectTab[]) {
  try {
    window.localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify(tabs));
  } catch (error) {
    console.error("The open tabs couldn't be saved", error);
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

function add(project: IProject, userId: string) {
  const tabs = getSnapshot();
  if (tabs.some((tab) => tab._id === project._id)) return;
  write([...tabs, toTab(project, userId)]);
}

function remove(projectId: string) {
  write(getSnapshot().filter((tab) => tab._id !== projectId));
}

export const tabsStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  add,
  remove,
};
