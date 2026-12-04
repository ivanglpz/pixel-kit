import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isLeftSidebarTab, type LeftSidebarTab } from "./left-sidebar-store";
import { GuestAccountEmptyState } from "@/editor/guest/components/GuestAccountEmptyState";
import { useAccountGate } from "../../hooks/useAccountGate";
import { useLeftSidebarTab } from "../../hooks/useLeftSidebarTab";
import { useStore } from "@/hooks/useStore";
import { sidebarLayoutStore } from "../layout/sidebar-layout-store";
import { cn } from "@/lib/utils";
import { SidebarCollapseButton } from "../layout/SidebarCollapseButton";
import { LeftSidebarRail } from "./LeftSidebarRail";
import { ResourcesPanel } from "./assets/ResourcesPanel";
import { LayersPanel } from "./LayersPanel";
import { PagesPanel } from "./PagesPanel";
import { VariablesPanel } from "./variables/VariablesPanel";
import { useTranslations } from "next-intl";

interface LeftSidebarTabEntry {
  readonly value: LeftSidebarTab;
  readonly keepMounted: boolean;
  readonly requiresAccount: boolean;
  readonly panel: ReactNode;
}

const LEFT_SIDEBAR_TAB_ENTRIES: readonly LeftSidebarTabEntry[] = [
  {
    value: "layers",
    keepMounted: true,
    requiresAccount: false,
    panel: (
      <>
        <PagesPanel />
        <LayersPanel />
      </>
    ),
  },
  {
    value: "assets",
    keepMounted: false,
    requiresAccount: true,
    panel: <ResourcesPanel />,
  },
  {
    value: "variables",
    keepMounted: false,
    requiresAccount: true,
    panel: <VariablesPanel />,
  },
];

function LeftSidebarTabs() {
  const t = useTranslations("editor.sidebar");
  const { tab, setTab } = useLeftSidebarTab();
  const { isGuest } = useAccountGate();

  const handleTabChange = (value: string) => {
    if (isLeftSidebarTab(value)) setTab(value);
  };

  return (
    <Tabs
      value={tab}
      onValueChange={handleTabChange}
      className="min-h-0 flex-1 overflow-hidden"
    >
      <TabsList aria-label={t("left")}>
        {LEFT_SIDEBAR_TAB_ENTRIES.map((entry) => (
          <TabsTrigger key={entry.value} value={entry.value}>
            {t(`tabs.${entry.value}`)}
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
          {isGuest && entry.requiresAccount ? (
            <GuestAccountEmptyState />
          ) : (
            entry.panel
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function LeftSidebar() {
  const layout = useStore(sidebarLayoutStore);
  const isCompact = layout.left === "compact";

  return (
    <aside className="relative flex min-h-0 overflow-hidden border-r border-edge bg-panel">
      {isCompact && <LeftSidebarRail />}
      <div
        className={cn(
          "relative flex min-h-0 w-[239px] shrink-0 flex-col",
          isCompact && "hidden",
        )}
      >
        <LeftSidebarTabs />
        <SidebarCollapseButton
          side="left"
          className="absolute top-1.5 right-1"
        />
      </div>
    </aside>
  );
}
