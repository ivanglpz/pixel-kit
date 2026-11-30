import {
  createRecentListStore,
  pushRecentItem,
  readRecentList,
  type RecentListConfig,
} from "@/stores/recent-list";

export const RECENT_FONTS_STORAGE_KEY = "pixel-kit:recent-fonts:v1";
export const MAX_RECENT_FONTS = 5;

function readFamily(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

const RECENT_FONTS: RecentListConfig<string> = {
  storageKey: RECENT_FONTS_STORAGE_KEY,
  max: MAX_RECENT_FONTS,
  saveErrorMessage: "The recent fonts couldn't be saved",
  readItem: readFamily,
  isSame: (left, right) => left === right,
};

export function readRecentFonts(raw: string | null): readonly string[] {
  return readRecentList(RECENT_FONTS, raw);
}

export function pushRecentFont(
  list: readonly string[],
  family: string,
): readonly string[] {
  return pushRecentItem(RECENT_FONTS, list, family);
}

export const recentFontsStore = createRecentListStore(RECENT_FONTS);
