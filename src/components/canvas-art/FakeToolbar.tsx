import { cn } from "@/lib/utils";
import {
  Circle,
  MousePointer2,
  PenTool,
  Square,
  Type,
  type LucideIcon,
} from "lucide-react";

interface FakeToolbarProps {
  readonly className?: string;
}

const TOOLS: readonly { readonly name: string; readonly Icon: LucideIcon }[] = [
  { name: "move", Icon: MousePointer2 },
  { name: "frame", Icon: Square },
  { name: "ellipse", Icon: Circle },
  { name: "text", Icon: Type },
  { name: "pen", Icon: PenTool },
];

export function FakeToolbar({ className }: FakeToolbarProps) {
  return (
    <div
      className={cn(
        "absolute left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-card/85 p-1 shadow-sm backdrop-blur",
        className,
      )}
    >
      {TOOLS.map(({ name, Icon }, index) => (
        <span
          key={name}
          className={cn(
            "flex size-8 items-center justify-center rounded-full text-muted-foreground",
            index === 0 && "bg-brand text-on-brand",
          )}
        >
          <Icon className="size-4" />
        </span>
      ))}
    </div>
  );
}
