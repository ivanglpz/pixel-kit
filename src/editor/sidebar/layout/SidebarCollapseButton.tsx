import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { IconButton } from "@/components/ui/icon-button";
import { useStore } from "@/hooks/useStore";
import type { SidebarSide } from "./sidebar-layout";
import { sidebarLayoutStore } from "./sidebar-layout-store";

interface SidebarCollapseButtonProps {
  readonly side: SidebarSide;
  readonly className?: string;
}

const SHORTCUT_LABELS: Record<SidebarSide, string> = {
  left: "⌥⌘1",
  right: "⌥⌘2",
};

const COLLAPSE_ICONS: Record<SidebarSide, ReactNode> = {
  left: <PanelLeftClose aria-hidden="true" />,
  right: <PanelRightClose aria-hidden="true" />,
};

const EXPAND_ICONS: Record<SidebarSide, ReactNode> = {
  left: <PanelLeftOpen aria-hidden="true" />,
  right: <PanelRightOpen aria-hidden="true" />,
};

export function SidebarCollapseButton({
  side,
  className,
}: SidebarCollapseButtonProps) {
  const t = useTranslations("editor.sidebar");
  const layout = useStore(sidebarLayoutStore);
  const isExpanded = layout[side] === "expanded";

  return (
    <IconButton
      aria-label={isExpanded ? t("collapse") : t("expand")}
      shortcut={SHORTCUT_LABELS[side]}
      tooltipSide={side === "left" ? "right" : "left"}
      className={className}
      onClick={() => sidebarLayoutStore.toggle(side)}
    >
      {isExpanded ? COLLAPSE_ICONS[side] : EXPAND_ICONS[side]}
    </IconButton>
  );
}
