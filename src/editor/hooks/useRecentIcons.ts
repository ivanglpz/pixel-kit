import { useStore } from "@/hooks/useStore";
import { recentIconsStore, type RecentIcon } from "@/stores/recent-icons";

export function useRecentIcons() {
  const recentIcons = useStore(recentIconsStore);

  const pushRecentIcon = (icon: RecentIcon) => recentIconsStore.push(icon);
  const clearRecentIcons = () => recentIconsStore.clear();

  return { recentIcons, pushRecentIcon, clearRecentIcons };
}
