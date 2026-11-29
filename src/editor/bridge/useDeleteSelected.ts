import { useCore } from "./CoreContext";

export function useDeleteSelected(): () => void {
  const core = useCore();

  return () => {
    const { doc, selectedIds } = core.getSnapshot();
    if (doc.currentPageId === null || selectedIds.length === 0) return;
    core.dispatch({
      kind: "deleteNodes",
      pageId: doc.currentPageId,
      nodeIds: selectedIds,
    });
  };
}
