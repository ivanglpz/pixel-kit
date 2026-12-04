import { Image as ImageIcon, Layers, Variable } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { IconButton } from "@/components/ui/icon-button";
import { Separator } from "@/components/ui/separator";
import { useLeftSidebarTab } from "../../hooks/useLeftSidebarTab";
import { SidebarCollapseButton } from "../layout/SidebarCollapseButton";
import { sidebarLayoutStore } from "../layout/sidebar-layout-store";
import { LEFT_SIDEBAR_TABS, type LeftSidebarTab } from "./left-sidebar-store";

const TAB_ICONS: Record<LeftSidebarTab, ReactNode> = {
  layers: <Layers aria-hidden="true" />,
  assets: <ImageIcon aria-hidden="true" />,
  variables: <Variable aria-hidden="true" />,
};

export function LeftSidebarRail() {
  const t = useTranslations("editor.sidebar");
  const { tab, setTab } = useLeftSidebarTab();

  const openTab = (next: LeftSidebarTab) => {
    setTab(next);
    sidebarLayoutStore.setMode("left", "expanded");
  };

  return (
    <nav
      aria-label={t("leftRail")}
      className="flex h-full w-[47px] shrink-0 flex-col items-center gap-1 py-2"
    >
      <SidebarCollapseButton side="left" />
      <Separator className="my-1 w-5 bg-edge" />
      {LEFT_SIDEBAR_TABS.map((entry) => (
        <IconButton
          key={entry}
          aria-label={t(`tabs.${entry}`)}
          tooltipSide="right"
          pressed={entry === tab}
          onClick={() => openTab(entry)}
        >
          {TAB_ICONS[entry]}
        </IconButton>
      ))}
    </nav>
  );
}
