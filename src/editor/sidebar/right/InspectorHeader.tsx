import { IconButton } from "@/components/ui/icon-button";
import { Component, Diamond, File, Layers, Pencil } from "lucide-react";
import type { ReactNode } from "react";
import {
  useSelectedCount,
  useSelectedKind,
  useSelectionTitle,
} from "../../bridge/useSelectedProps";
import {
  useCanCreateComponent,
  useComponentPanel,
  type ComponentPanel,
} from "../../bridge/component-panel";
import { useComponentActions } from "../../bridge/useComponentActions";
import { CREATE_COMPONENT_SHORTCUT_LABEL } from "../../constants/shortcuts";
import type { NodeKind } from "../../core/types";
import { iconsWithTools } from "@/editor/toolbar/tool-icons";
import type { InspectorMode } from "../../utils/inspector";
import { SidebarCollapseButton } from "../layout/SidebarCollapseButton";
import { useTranslations } from "next-intl";

interface InspectorHeaderProps {
  readonly mode: InspectorMode;
}

interface Headings {
  readonly page: string;
  readonly draw: string;
  readonly layer: string;
  readonly selected: string;
}

interface HeaderContent {
  readonly heading: string;
  readonly icon: ReactNode;
}

function resolveSelectionHeading(
  count: number,
  title: string | null,
  headings: Headings,
): string {
  if (count > 1) return headings.selected;
  return title ?? headings.layer;
}

function resolveSelectionIcon(
  count: number,
  kind: NodeKind | null,
  panel: ComponentPanel,
): ReactNode {
  if (count > 1 || kind === null) return <Layers />;
  if (panel.kind === "component") return <Component className="text-brand" />;
  if (panel.kind === "instance") return <Diamond className="text-brand" />;
  if (panel.kind === "broken") return <Diamond className="text-subtle" />;
  return iconsWithTools[kind];
}

function resolveHeaderContent(
  mode: InspectorMode,
  count: number,
  kind: NodeKind | null,
  title: string | null,
  headings: Headings,
  panel: ComponentPanel,
): HeaderContent {
  if (mode === "page") return { heading: headings.page, icon: <File /> };
  if (mode === "draw") return { heading: headings.draw, icon: <Pencil /> };
  return {
    heading: resolveSelectionHeading(count, title, headings),
    icon: resolveSelectionIcon(count, kind, panel),
  };
}

function useHeaderContent(mode: InspectorMode): HeaderContent {
  const t = useTranslations("editor.inspector.headings");
  const count = useSelectedCount();
  const kind = useSelectedKind();
  const title = useSelectionTitle();
  const panel = useComponentPanel();

  const headings: Headings = {
    page: t("page"),
    draw: t("draw"),
    layer: t("layer"),
    selected: t("selected", { count }),
  };
  return resolveHeaderContent(mode, count, kind, title, headings, panel);
}

export function InspectorHeader({ mode }: InspectorHeaderProps) {
  const content = useHeaderContent(mode);
  const canCreateComponent = useCanCreateComponent();

  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-edge px-3">
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center text-subtle [&_svg]:size-3.5"
      >
        {content.icon}
      </span>
      <h2
        className="min-w-0 flex-1 truncate text-xs font-medium"
        title={content.heading}
      >
        {content.heading}
      </h2>
      {mode === "selection" && canCreateComponent ? (
        <CreateComponentButton />
      ) : null}
      <SidebarCollapseButton side="right" className="size-6" />
    </header>
  );
}

function CreateComponentButton() {
  const t = useTranslations("editor.components");
  const actions = useComponentActions();

  return (
    <IconButton
      aria-label={t("component.create")}
      shortcut={CREATE_COMPONENT_SHORTCUT_LABEL}
      className="size-6"
      onClick={() => actions.createSelected(t("pageName"))}
    >
      <Component aria-hidden="true" />
    </IconButton>
  );
}
