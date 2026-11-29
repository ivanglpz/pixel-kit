import { getCurrentPage, getNode } from "../core/document";
import { canBindProp } from "../core/variables/bindable";
import type { BindableProp } from "../core/variables/types";
import { useCore } from "./CoreContext";

export function useBindVariable(): (
  prop: BindableProp,
  variableId: string | null,
) => void {
  const core = useCore();

  return (prop, variableId) => {
    const { doc, selectedIds } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return;
    const nodeIds = selectedIds.filter((nodeId) => {
      const node = getNode(page, nodeId);
      return node !== null && canBindProp(node.kind, prop);
    });
    if (nodeIds.length === 0) return;
    core.dispatch({
      kind: "bindVariable",
      pageId: page.id,
      nodeIds,
      prop,
      variableId,
    });
  };
}
