import { parseColor, toHex } from "../../utils/color-model";
import {
  createRecentListStore,
  pushRecentItem,
  readRecentList,
  type RecentListConfig,
} from "@/stores/recent-list";

export const RECENT_COLORS_STORAGE_KEY = "pixel-kit:recent-colors:v1";
export const MAX_RECENT_COLORS = 8;

function readColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const parsed = parseColor(value);
  return parsed === null ? null : toHex(parsed);
}

const RECENT_COLORS: RecentListConfig<string> = {
  storageKey: RECENT_COLORS_STORAGE_KEY,
  max: MAX_RECENT_COLORS,
  saveErrorMessage: "The recent colors couldn't be saved",
  readItem: readColor,
  isSame: (left, right) => left === right,
};

export function readRecentColors(raw: string | null): readonly string[] {
  return readRecentList(RECENT_COLORS, raw);
}

export function pushRecentColor(
  list: readonly string[],
  color: string,
): readonly string[] {
  return pushRecentItem(RECENT_COLORS, list, color);
}

export const recentColorsStore = createRecentListStore(RECENT_COLORS);
