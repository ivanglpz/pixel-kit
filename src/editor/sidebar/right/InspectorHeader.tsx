import { IconButton } from "@/components/ui/icon-button";
import { FEATURES } from "@/config/features";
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
import { useTranslations } from "next-intl";

interface InspectorHeaderProps {
  mode: InspectorMode;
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

export function InspectorHeader({ mode }: InspectorHeaderProps) {
  const t = useTranslations("editor.inspector.headings");
  const count = useSelectedCount();
  const kind = useSelectedKind();
  const title = useSelectionTitle();
  const tComponents = useTranslations("editor.components");
  const panel = useComponentPanel();
  const canCreateComponent = useCanCreateComponent();
  const actions = useComponentActions();

  const headings: Headings = {
    page: t("page"),
    draw: t("draw"),
    layer: t("layer"),
    selected: t("selected", { count }),
  };
  const content = resolveHeaderContent(
    mode,
    count,
    kind,
    title,
    headings,
    panel,
  );
  const createLabel = tComponents("component.create");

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
      {FEATURES.designComponents &&
      mode === "selection" &&
      canCreateComponent ? (
        <IconButton
          aria-label={createLabel}
          shortcut={CREATE_COMPONENT_SHORTCUT_LABEL}
          className="size-6"
          onClick={() => actions.createSelected(tComponents("pageName"))}
        >
          <Component aria-hidden="true" />
        </IconButton>
      ) : null}
    </header>
  );
}
