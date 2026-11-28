import type { NodeProps } from "../core/types";
import { useCore } from "./CoreContext";

export function useUpdateNode(
  nodeId: string,
): (props: Partial<NodeProps>) => void {
  const core = useCore();

  return (props) => {
    const { currentPageId } = core.getSnapshot().doc;
    if (currentPageId === null) return;
    core.dispatch({
      kind: "setProps",
      pageId: currentPageId,
      nodeIds: [nodeId],
      props,
    });
  };
}

export function useUpdateSelected(): (props: Partial<NodeProps>) => void {
  const core = useCore();

  return (props) => {
    const { doc, selectedIds } = core.getSnapshot();
    if (doc.currentPageId === null || selectedIds.length === 0) return;
    core.dispatch({
      kind: "setProps",
      pageId: doc.currentPageId,
      nodeIds: selectedIds,
      props,
    });
  };
}
