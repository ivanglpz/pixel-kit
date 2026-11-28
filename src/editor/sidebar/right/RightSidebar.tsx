import { selectTool } from "../../bridge/selectors";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useSelectedCount } from "../../bridge/useSelectedProps";
import { resolveInspectorMode } from "../../utils/inspector";
import { DrawInspector } from "./DrawInspector";
import { InspectorHeader } from "./InspectorHeader";
import { PageInspector } from "./PageInspector";
import { ShapeInspector } from "./ShapeInspector";

export function RightSidebar() {
  const tool = useCoreSelector("tool", selectTool);
  const selectedCount = useSelectedCount();

  const mode = resolveInspectorMode(tool, selectedCount);

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden border-l border-edge bg-panel">
      <InspectorHeader mode={mode} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {mode === "page" && <PageInspector />}
        {mode === "draw" && <DrawInspector />}
        {mode === "selection" && <ShapeInspector />}
      </div>
    </aside>
  );
}
