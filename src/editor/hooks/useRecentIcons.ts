import { useSyncExternalStore } from "react";
import { recentIconsStore, type RecentIcon } from "@/stores/recent-icons";

export function useRecentIcons() {
  const recentIcons = useSyncExternalStore(
    recentIconsStore.subscribe,
    recentIconsStore.getSnapshot,
    recentIconsStore.getServerSnapshot,
  );

  const pushRecentIcon = (icon: RecentIcon) => recentIconsStore.push(icon);
  const clearRecentIcons = () => recentIconsStore.clear();

  return { recentIcons, pushRecentIcon, clearRecentIcons };
}
