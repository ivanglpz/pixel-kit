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
    <aside className="p-3 bg-bg border-l [border-left-style:solid] border-l-line overflow-hidden overflow-y-scroll gap-3 flex flex-col">
      <Valid isValid={tool === "MOVE" && selectedCount === 0}>
        <SidebarRightColorBg />
      </Valid>
      <Valid isValid={tool === "MOVE" && selectedCount > 0}>
        <ShapePanel />
      </Valid>
      <Valid isValid={tool === "DRAW"}>
        <Drawing />
      </Valid>
    </aside>
  );
}
