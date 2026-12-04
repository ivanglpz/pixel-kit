import { useEffect } from "react";
import { bindSidebarShortcuts } from "./sidebar-shortcuts";
import { sidebarLayoutStore } from "./sidebar-layout-store";

export function useSidebarShortcuts() {
  useEffect(
    () =>
      bindSidebarShortcuts(window, (shortcut) => {
        if (shortcut.kind === "toggle-both") sidebarLayoutStore.toggleBoth();
        else sidebarLayoutStore.toggle(shortcut.side);
      }),
    [],
  );
}
