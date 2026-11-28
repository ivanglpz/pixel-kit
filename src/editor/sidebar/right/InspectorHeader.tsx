import { Layers } from "lucide-react";
import {
  useSelectedCount,
  useSelectedKind,
  useSelectionTitle,
} from "../../bridge/useSelectedProps";
import { iconsWithTools } from "../../icons/tool-icons";

function resolveHeading(count: number, title: string | null): string {
  if (count > 1) return `${count} layers selected`;
  return title ?? "Layer";
}

export function InspectorHeader() {
  const count = useSelectedCount();
  const kind = useSelectedKind();
  const title = useSelectionTitle();

  const heading = resolveHeading(count, title);
  const icon = count > 1 || kind === null ? <Layers /> : iconsWithTools[kind];

  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-edge px-3">
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center text-subtle [&_svg]:size-3.5"
      >
        {icon}
      </span>
      <h2 className="truncate text-xs font-medium" title={heading}>
        {heading}
      </h2>
    </header>
  );
}
