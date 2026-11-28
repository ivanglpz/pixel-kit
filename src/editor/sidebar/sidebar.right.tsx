import { Valid } from "@/components/valid";
import { useConfiguration } from "@/editor/hooks/useConfiguration";
import { useAtomValue } from "jotai";
import { FC } from "react";
import { SELECTED_SHAPES_BY_IDS_ATOM } from "../states/shape";
import TOOL_ATOM from "../states/tool";
import { Drawing } from "./drawing";
import { SidebarRightColorBg } from "./sidebar-right-color-bg";
import { LayoutShapeConfig } from "./sidebar-right-shape";

const SidebarRight: FC = () => {
  const { config } = useConfiguration();

  const shapeIds = useAtomValue(SELECTED_SHAPES_BY_IDS_ATOM);
  const tool = useAtomValue(TOOL_ATOM);

  return (
    <aside className="p-3 bg-bg border-l [border-left-style:solid] border-l-line overflow-hidden overflow-y-scroll gap-3 flex flex-col">
      <Valid
        isValid={
          tool === "MOVE" && shapeIds.length === 0 && config?.show_canvas_config
        }
      >
        <SidebarRightColorBg />
      </Valid>
      <Valid isValid={tool === "MOVE" && shapeIds.length > 0}>
        <LayoutShapeConfig />
      </Valid>
      <Valid isValid={tool === "DRAW"}>
        <Drawing />
      </Valid>
    </aside>
  );
};

export default SidebarRight;
