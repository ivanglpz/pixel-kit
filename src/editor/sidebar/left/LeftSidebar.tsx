import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isLeftSidebarTab, type LeftSidebarTab } from "@/stores/leftSidebar";
import { useLeftSidebarTab } from "../../hooks/useLeftSidebarTab";
import { AssetsPanel } from "./assets/AssetsPanel";
import { LayersPanel } from "./LayersPanel";
import { PagesPanel } from "./PagesPanel";
import { VariablesPanel } from "./variables/VariablesPanel";

interface LeftSidebarTabEntry {
  readonly value: LeftSidebarTab;
  readonly label: string;
  readonly keepMounted: boolean;
  readonly panel: ReactNode;
}

const LEFT_SIDEBAR_TAB_ENTRIES: readonly LeftSidebarTabEntry[] = [
  {
    value: "layers",
    label: "Layers",
    keepMounted: true,
    panel: (
      <>
        <PagesPanel />
        <LayersPanel />
      </>
    ),
  },
  {
    value: "assets",
    label: "Assets",
    keepMounted: false,
    panel: <AssetsPanel />,
  },
  {
    value: "variables",
    label: "Variables",
    keepMounted: false,
    panel: <VariablesPanel />,
  },
];

export function LeftSidebar() {
  const { tab, setTab } = useLeftSidebarTab();

  const handleTabChange = (value: string) => {
    if (isLeftSidebarTab(value)) setTab(value);
  };

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden border-r border-edge bg-panel">
      <Tabs
        value={tab}
        onValueChange={handleTabChange}
        className="min-h-0 flex-1 overflow-hidden"
      >
        <TabsList aria-label="Left sidebar">
          {LEFT_SIDEBAR_TAB_ENTRIES.map((entry) => (
            <TabsTrigger key={entry.value} value={entry.value}>
              {entry.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {LEFT_SIDEBAR_TAB_ENTRIES.map((entry) => (
          <TabsContent
            key={entry.value}
            value={entry.value}
            forceMount={entry.keepMounted ? true : undefined}
            hidden={entry.value !== tab}
            className="flex flex-col overflow-hidden data-[state=inactive]:hidden"
          >
            {entry.panel}
          </TabsContent>
        ))}
      </Tabs>
    </aside>
  );
}
