import { useStore } from "@/hooks/useStore";
import { recentFontsStore } from "./recent-fonts";

export function useRecentFonts() {
  const recentFonts = useStore(recentFontsStore);

  const pushRecentFont = (family: string) => recentFontsStore.push(family);

  return { recentFonts, pushRecentFont };
}
