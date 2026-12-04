import { selectTool } from "../../bridge/selectors";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useSelectedCount } from "../../bridge/useSelectedProps";
import { resolveInspectorMode } from "../../utils/inspector";
import { useStore } from "@/hooks/useStore";
import { sidebarLayoutStore } from "../layout/sidebar-layout-store";
import { cn } from "@/lib/utils";
import { DrawInspector } from "./DrawInspector";
import { InspectorHeader } from "./InspectorHeader";
import { PageInspector } from "./PageInspector";
import { RightSidebarRail } from "./RightSidebarRail";
import { ShapeInspector } from "./ShapeInspector";

export function RightSidebar() {
  const tool = useCoreSelector("tool", selectTool);
  const selectedCount = useSelectedCount();

  const layout = useStore(sidebarLayoutStore);
  const isCompact = layout.right === "compact";

  const mode = resolveInspectorMode(tool, selectedCount);

  return (
    <aside className="flex min-h-0 overflow-hidden border-l border-edge bg-panel">
      {isCompact && <RightSidebarRail />}
      <div
        className={cn(
          "flex min-h-0 w-[255px] shrink-0 flex-col",
          isCompact && "hidden",
        )}
      >
        <InspectorHeader mode={mode} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          {mode === "page" && <PageInspector />}
          {mode === "draw" && <DrawInspector />}
          {mode === "selection" && <ShapeInspector />}
        </div>
      </div>
    </aside>
  );
}
