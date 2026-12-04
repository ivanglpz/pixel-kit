import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useStore } from "@/hooks/useStore";
import { resolveGridColumns } from "./sidebar-layout";
import { sidebarLayoutStore } from "./sidebar-layout-store";
import { useSidebarShortcuts } from "./useSidebarShortcuts";

interface EditorLayoutProps {
  readonly className: string;
  readonly children: ReactNode;
}

export function EditorLayout({ className, children }: EditorLayoutProps) {
  const layout = useStore(sidebarLayoutStore);
  useSidebarShortcuts();

  return (
    <div
      className={cn(
        "relative grid w-full overflow-hidden bg-panel transition-[grid-template-columns] duration-200 ease-out motion-reduce:transition-none",
        resolveGridColumns(layout),
        className,
      )}
    >
      {children}
    </div>
  );
}
