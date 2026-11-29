import { File, Layers, Pencil } from "lucide-react";
import type { ReactNode } from "react";
import {
  useSelectedCount,
  useSelectedKind,
  useSelectionTitle,
} from "../../bridge/useSelectedProps";
import type { NodeKind } from "../../core/types";
import { iconsWithTools } from "../../icons/tool-icons";
import type { InspectorMode } from "../../utils/inspector";

interface InspectorHeaderProps {
  mode: InspectorMode;
}

interface HeaderContent {
  readonly heading: string;
  readonly icon: ReactNode;
}

function resolveSelectionHeading(count: number, title: string | null): string {
  if (count > 1) return `${count} layers selected`;
  return title ?? "Layer";
}

function resolveHeaderContent(
  mode: InspectorMode,
  count: number,
  kind: NodeKind | null,
  title: string | null,
): HeaderContent {
  if (mode === "page") return { heading: "Page", icon: <File /> };
  if (mode === "draw") return { heading: "Draw", icon: <Pencil /> };
  return {
    heading: resolveSelectionHeading(count, title),
    icon: count > 1 || kind === null ? <Layers /> : iconsWithTools[kind],
  };
}

export function InspectorHeader({ mode }: InspectorHeaderProps) {
  const count = useSelectedCount();
  const kind = useSelectedKind();
  const title = useSelectionTitle();

  const content = resolveHeaderContent(mode, count, kind, title);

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
