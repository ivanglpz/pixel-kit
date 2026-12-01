import { useStore } from "@/hooks/useStore";
import { leftSidebarStore } from "@/editor/sidebar/left/left-sidebar-store";
import { resourceSegmentStore } from "@/editor/sidebar/left/resource-segment-store";

export function useLeftSidebarTab() {
  const state = useStore(leftSidebarStore);
  const resourceSegment = useStore(resourceSegmentStore);

  return {
    tab: state.tab,
    setTab: leftSidebarStore.setTab,
    resourceSegment,
    setResourceSegment: resourceSegmentStore.setSegment,
    assetSort: state.assetSort,
    setAssetSort: leftSidebarStore.setAssetSort,
    variablesDialog: state.variablesDialog,
    openVariablesDialog: leftSidebarStore.openVariablesDialog,
    closeVariablesDialog: leftSidebarStore.closeVariablesDialog,
  };
}
