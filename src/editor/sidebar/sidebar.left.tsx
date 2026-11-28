import { FC } from "react";
import { SidebarLeftPages } from "./sidebar-left-pages";
import { SidebarLeftShapes } from "./sidebar-left-shapes";

export const SidebarLeft: FC = () => {
  return (
    <aside className="p-3 bg-bg border-r [border-right-style:solid] border-r-line overflow-hidden">
      {/* <Segmentation>
        <Segmentation.Item id="1" title="Layers"> */}
      <div className="grid grid-rows-[180px_1px_1fr] overflow-hidden h-full gap-3">
        <SidebarLeftPages />

        <div className="w-full h-px dark:bg-gray-700 bg-gray-150"></div>

        <SidebarLeftShapes />
      </div>
    </aside>
  );
};
