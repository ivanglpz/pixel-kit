import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isLeftSidebarTab, type LeftSidebarTab } from "./left-sidebar-store";
import { GuestAccountEmptyState } from "@/editor/guest/components/GuestAccountEmptyState";
import { useAccountGate } from "../../hooks/useAccountGate";
import { useLeftSidebarTab } from "../../hooks/useLeftSidebarTab";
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

export function LeftSidebar() {
  const t = useTranslations("editor.sidebar");
  const { tab, setTab } = useLeftSidebarTab();
  const { isGuest } = useAccountGate();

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
    </aside>
  );
}
