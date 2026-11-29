import { leftSidebarStore } from "@/stores/leftSidebar";
import { useSyncExternalStore } from "react";

export function useLeftSidebarTab() {
  const state = useSyncExternalStore(
    leftSidebarStore.subscribe,
    leftSidebarStore.getSnapshot,
    leftSidebarStore.getServerSnapshot,
  );

  return {
    tab: state.tab,
    setTab: leftSidebarStore.setTab,
    assetSort: state.assetSort,
    setAssetSort: leftSidebarStore.setAssetSort,
    variablesDialog: state.variablesDialog,
    openVariablesDialog: leftSidebarStore.openVariablesDialog,
    closeVariablesDialog: leftSidebarStore.closeVariablesDialog,
  };
}
