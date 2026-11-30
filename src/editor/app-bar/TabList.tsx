import type { ReactNode } from "react";

interface TabListProps {
  readonly label: string;
  readonly children: ReactNode;
}

const STOPPED_KEYS = ["Delete", "Backspace", "ArrowLeft", "ArrowRight"];

function resolveArrowStep(key: string): number {
  if (key === "ArrowRight") return 1;
  if (key === "ArrowLeft") return -1;
  return 0;
}

export function TabList({ label, children }: TabListProps) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (STOPPED_KEYS.includes(event.key)) event.stopPropagation();
    const step = resolveArrowStep(event.key);
    if (step === 0) return;
    const links = Array.from(
      event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[role="tab"]'),
    );
    const index = links.findIndex((link) => link === event.target);
    if (index === -1) return;
    event.preventDefault();
    links.at((index + step) % links.length)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {children}
    </div>
  );
}
