import type { ReactNode } from "react";

interface SidebarSectionHeaderProps {
  readonly title: string;
  readonly actions: ReactNode | null;
}

export function SidebarSectionHeader({
  title,
  actions,
}: SidebarSectionHeaderProps) {
  return (
    <header className="flex h-8 shrink-0 items-center justify-between px-3">
      <h2 className="text-2xs font-medium text-subtle">{title}</h2>
      {actions}
    </header>
  );
}
