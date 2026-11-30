import { useStore } from "@/hooks/useStore";
import { leftSidebarStore } from "@/editor/sidebar/left/left-sidebar-store";

export function useLeftSidebarTab() {
  const state = useStore(leftSidebarStore);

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
