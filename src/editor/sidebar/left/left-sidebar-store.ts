import type { VariableType } from "@/editor/variables";
import { createListeners } from "@/lib/store";
import type { AssetSort } from "@/domain/assets";

export const LEFT_SIDEBAR_TABS = ["layers", "assets", "variables"] as const;

export type LeftSidebarTab = (typeof LEFT_SIDEBAR_TABS)[number];

export interface LeftSidebarState {
  readonly tab: LeftSidebarTab;
  readonly assetSort: AssetSort;
  readonly variablesDialog: VariablesDialogState;
}

export type VariablesDialogFilter = VariableType | "all";

export type VariablesDialogState =
  | { readonly kind: "closed" }
  | { readonly kind: "open"; readonly filter: VariablesDialogFilter };

const CLOSED_VARIABLES_DIALOG: VariablesDialogState = { kind: "closed" };

interface LeftSidebarCell {
  state: LeftSidebarState;
}

const DEFAULT_STATE: LeftSidebarState = {
  tab: "layers",
  assetSort: "newest",
  variablesDialog: CLOSED_VARIABLES_DIALOG,
};

const cell: { current: LeftSidebarCell } = {
  current: { state: DEFAULT_STATE },
};

const { subscribe, notify } = createListeners({ storageEvents: false });

export function isLeftSidebarTab(value: string): value is LeftSidebarTab {
  return LEFT_SIDEBAR_TABS.some((tab) => tab === value);
}

function getSnapshot(): LeftSidebarState {
  return cell.current.state;
}

function getServerSnapshot(): LeftSidebarState {
  return DEFAULT_STATE;
}

function setTab(tab: LeftSidebarTab) {
  if (cell.current.state.tab === tab) return;
  cell.current = { ...cell.current, state: { ...cell.current.state, tab } };
  notify();
}

function setAssetSort(assetSort: AssetSort) {
  if (cell.current.state.assetSort === assetSort) return;
  cell.current = {
    ...cell.current,
    state: { ...cell.current.state, assetSort },
  };
  notify();
}

function openVariablesDialog(filter: VariablesDialogFilter) {
  cell.current = {
    ...cell.current,
    state: { ...cell.current.state, variablesDialog: { kind: "open", filter } },
  };
  notify();
}

function closeVariablesDialog() {
  if (cell.current.state.variablesDialog.kind === "closed") return;
  cell.current = {
    ...cell.current,
    state: { ...cell.current.state, variablesDialog: CLOSED_VARIABLES_DIALOG },
  };
  notify();
}

export const leftSidebarStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  setTab,
  setAssetSort,
  openVariablesDialog,
  closeVariablesDialog,
};
