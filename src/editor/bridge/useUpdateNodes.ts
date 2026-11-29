import { getCurrentPage } from "../core/document";
import { planRotateTo } from "../core/interaction/transform";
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

export function useRotateSelected(): (degrees: number) => void {
  const core = useCore();

  return (degrees) => {
    const { doc, selectedIds } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return;
    const commands = planRotateTo(page, selectedIds, degrees);
    if (commands.length > 0) core.transaction(commands);
  };
}
