import type { AssetSort } from "@/utils/assets";

export const LEFT_SIDEBAR_TABS = ["layers", "assets"] as const;

export type LeftSidebarTab = (typeof LEFT_SIDEBAR_TABS)[number];

export interface LeftSidebarState {
  readonly tab: LeftSidebarTab;
  readonly assetSort: AssetSort;
}

type Listener = () => void;

interface LeftSidebarCell {
  state: LeftSidebarState;
  listeners: readonly Listener[];
}

const DEFAULT_STATE: LeftSidebarState = {
  tab: "layers",
  assetSort: "newest",
};

const cell: LeftSidebarCell = { state: DEFAULT_STATE, listeners: [] };

export function isLeftSidebarTab(value: string): value is LeftSidebarTab {
  return LEFT_SIDEBAR_TABS.some((tab) => tab === value);
}

function notify() {
  cell.listeners.forEach((listener) => listener());
}

function getSnapshot(): LeftSidebarState {
  return cell.state;
}

function getServerSnapshot(): LeftSidebarState {
  return DEFAULT_STATE;
}

function subscribe(listener: Listener): () => void {
  cell.listeners = [...cell.listeners, listener];
  return () => {
    cell.listeners = cell.listeners.filter(
      (candidate) => candidate !== listener,
    );
  };
}

function setTab(tab: LeftSidebarTab) {
  if (cell.state.tab === tab) return;
  cell.state = { ...cell.state, tab };
  notify();
}

function setAssetSort(assetSort: AssetSort) {
  if (cell.state.assetSort === assetSort) return;
  cell.state = { ...cell.state, assetSort };
  notify();
}

export const leftSidebarStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  setTab,
  setAssetSort,
};
