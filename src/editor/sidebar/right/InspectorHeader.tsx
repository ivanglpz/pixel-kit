import { File, Layers, Pencil } from "lucide-react";
import type { ReactNode } from "react";
import {
  useSelectedCount,
  useSelectedKind,
  useSelectionTitle,
} from "../../bridge/useSelectedProps";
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

function resolveHeaderContent(
  mode: InspectorMode,
  count: number,
  kind: NodeKind | null,
  title: string | null,
  headings: Headings,
): HeaderContent {
  if (mode === "page") return { heading: headings.page, icon: <File /> };
  if (mode === "draw") return { heading: headings.draw, icon: <Pencil /> };
  return {
    heading: resolveSelectionHeading(count, title, headings),
    icon: count > 1 || kind === null ? <Layers /> : iconsWithTools[kind],
  };
}

export function InspectorHeader({ mode }: InspectorHeaderProps) {
  const t = useTranslations("editor.inspector.headings");
  const count = useSelectedCount();
  const kind = useSelectedKind();
  const title = useSelectionTitle();

  const headings: Headings = {
    page: t("page"),
    draw: t("draw"),
    layer: t("layer"),
    selected: t("selected", { count }),
  };
  const content = resolveHeaderContent(mode, count, kind, title, headings);

  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-edge px-3">
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center text-subtle [&_svg]:size-3.5"
      >
        {content.icon}
      </span>
      <h2 className="truncate text-xs font-medium" title={content.heading}>
        {content.heading}
      </h2>
    </header>
  );
}
