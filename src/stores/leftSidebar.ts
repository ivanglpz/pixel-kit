import type { VariableType } from "@/editor/variables";
import type { AssetSort } from "@/utils/assets";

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

type Listener = () => void;

interface LeftSidebarCell {
  state: LeftSidebarState;
  listeners: readonly Listener[];
}

const DEFAULT_STATE: LeftSidebarState = {
  tab: "layers",
  assetSort: "newest",
  variablesDialog: CLOSED_VARIABLES_DIALOG,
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

function openVariablesDialog(filter: VariablesDialogFilter) {
  cell.state = { ...cell.state, variablesDialog: { kind: "open", filter } };
  notify();
}

function closeVariablesDialog() {
  if (cell.state.variablesDialog.kind === "closed") return;
  cell.state = { ...cell.state, variablesDialog: CLOSED_VARIABLES_DIALOG };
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
