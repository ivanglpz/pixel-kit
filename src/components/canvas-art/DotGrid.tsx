import { cn } from "@/lib/utils";

interface DotGridProps {
  readonly className?: string;
}

export function DotGrid({ className }: DotGridProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 bg-[radial-gradient(color-mix(in_oklab,var(--color-foreground)_16%,transparent)_1px,transparent_1px)] bg-[size:20px_20px]",
        className,
      )}
    />
  );
}
