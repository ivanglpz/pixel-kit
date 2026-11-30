import { isRecord } from "@/editor/document";
import {
  createRecentListStore,
  pushRecentItem,
  readRecentList,
  type RecentListConfig,
} from "@/stores/recent-list";

export const RECENT_ICONS_STORAGE_KEY = "pixel-kit:recent-icons:v1";
export const MAX_RECENT_ICONS = 16;

export interface RecentIcon {
  readonly catalogId: string;
  readonly name: string;
  readonly variant: string;
}

function isSameIcon(a: RecentIcon, b: RecentIcon): boolean {
  return (
    a.catalogId === b.catalogId && a.name === b.name && a.variant === b.variant
  );
}

function readRecentIcon(value: unknown): RecentIcon | null {
  if (!isRecord(value)) return null;
  const { catalogId, name, variant } = value;
  if (
    typeof catalogId !== "string" ||
    typeof name !== "string" ||
    typeof variant !== "string" ||
    catalogId === "" ||
    name === ""
  ) {
    return null;
  }
  return { catalogId, name, variant };
}

const RECENT_ICONS: RecentListConfig<RecentIcon> = {
  storageKey: RECENT_ICONS_STORAGE_KEY,
  max: MAX_RECENT_ICONS,
  saveErrorMessage: "The recent icons couldn't be saved",
  readItem: readRecentIcon,
  isSame: isSameIcon,
};

export function readRecentIcons(raw: string | null): readonly RecentIcon[] {
  return readRecentList(RECENT_ICONS, raw);
}

export function pushRecentIcon(
  list: readonly RecentIcon[],
  icon: RecentIcon,
): readonly RecentIcon[] {
  return pushRecentItem(RECENT_ICONS, list, icon);
}

export const recentIconsStore = createRecentListStore(RECENT_ICONS);
