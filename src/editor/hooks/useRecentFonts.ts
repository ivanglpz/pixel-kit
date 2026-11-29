import { useSyncExternalStore } from "react";
import { recentFontsStore } from "@/stores/recent-fonts";

export function useRecentFonts() {
  const recentFonts = useSyncExternalStore(
    recentFontsStore.subscribe,
    recentFontsStore.getSnapshot,
    recentFontsStore.getServerSnapshot,
  );

  const pushRecentFont = (family: string) => recentFontsStore.push(family);

  return { recentFonts, pushRecentFont };
}
