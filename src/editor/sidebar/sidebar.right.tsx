import { Valid } from "@/components/valid";
import { selectTool } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useSelectedCount } from "../bridge/useSelectedProps";
import { Drawing } from "./drawing";
import { SidebarRightColorBg } from "./sidebar-right-color-bg";
import { ShapePanel } from "./shape-panel/ShapePanel";

export function SidebarRight() {
  const tool = useCoreSelector("tool", selectTool);
  const selectedCount = useSelectedCount();

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden border-l border-edge bg-panel">
      <Valid isValid={tool === "MOVE" && selectedCount === 0}>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <SidebarRightColorBg />
        </div>
      </Valid>
      <Valid isValid={tool === "MOVE" && selectedCount > 0}>
        <ShapePanel />
      </Valid>
      <Valid isValid={tool === "DRAW"}>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <Drawing />
        </div>
      </Valid>
    </aside>
  );
}
