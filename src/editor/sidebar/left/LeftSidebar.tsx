import { LayersPanel } from "./LayersPanel";
import { PagesPanel } from "./PagesPanel";

export function LeftSidebar() {
  return (
    <aside className="flex min-h-0 flex-col overflow-hidden border-r border-edge bg-panel">
      <PagesPanel />
      <LayersPanel />
    </aside>
  );
}
