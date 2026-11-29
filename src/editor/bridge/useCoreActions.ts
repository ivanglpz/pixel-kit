import type { EditorCore } from "../core/session";
import { useCore } from "./CoreContext";

interface CoreActions {
  readonly select: EditorCore["select"];
  readonly toggleSelect: (nodeId: string) => void;
  readonly setTool: EditorCore["setTool"];
  readonly setDrawConfig: EditorCore["setDrawConfig"];
}

export function useCoreActions(): CoreActions {
  const core = useCore();

  const toggleSelect = (nodeId: string) => {
    const { selectedIds } = core.getSnapshot();
    core.select(
      selectedIds.includes(nodeId)
        ? selectedIds.filter((selectedId) => selectedId !== nodeId)
        : [...selectedIds, nodeId],
    );
  };

  return {
    select: core.select,
    toggleSelect,
    setTool: core.setTool,
    setDrawConfig: core.setDrawConfig,
  };
}
