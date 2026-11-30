import { cn } from "@/lib/utils";
import { useId } from "react";

interface DotGridProps {
  readonly className?: string;
}

const DOT_SPACING = 20;

export function DotGrid({ className }: DotGridProps) {
  const patternId = useId();

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 size-full text-foreground/15",
        className,
      )}
    >
      <defs>
        <pattern
          id={patternId}
          width={DOT_SPACING}
          height={DOT_SPACING}
          patternUnits="userSpaceOnUse"
        >
          <circle cx={1} cy={1} r={1} fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
