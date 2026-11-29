import { describe, expect, it } from "vitest";
import {
  MAX_RECENT_ICONS,
  pushRecentIcon,
  readRecentIcons,
  type RecentIcon,
} from "@/stores/recent-icons";

function icon(name: string): RecentIcon {
  return { catalogId: "lucide", name, variant: "default" };
}

describe("pushRecentIcon", () => {
  it("puts the latest icon first", () => {
    expect(pushRecentIcon([icon("a")], icon("b"))).toEqual([
      icon("b"),
      icon("a"),
    ]);
  });

  it("moves a repeated icon to the front without duplicating it", () => {
    expect(pushRecentIcon([icon("a"), icon("b")], icon("b"))).toEqual([
      icon("b"),
      icon("a"),
    ]);
  });

  it("keeps at most the limit", () => {
    const full = Array.from({ length: MAX_RECENT_ICONS }, (_, index) =>
      icon(`icon-${index}`),
    );
    const next = pushRecentIcon(full, icon("new"));
    expect(next).toHaveLength(MAX_RECENT_ICONS);
    expect(next[0]).toEqual(icon("new"));
    expect(next).not.toContainEqual(icon(`icon-${MAX_RECENT_ICONS - 1}`));
  });
});

describe("readRecentIcons", () => {
  it("reads a stored list", () => {
    expect(readRecentIcons(JSON.stringify([icon("a")]))).toEqual([icon("a")]);
  });

  it("returns an empty list for missing or invalid JSON", () => {
    expect(readRecentIcons(null)).toEqual([]);
    expect(readRecentIcons("{not json")).toEqual([]);
    expect(readRecentIcons(JSON.stringify({ catalogId: "lucide" }))).toEqual(
      [],
    );
  });

  it("drops malformed entries", () => {
    const raw = JSON.stringify([
      icon("a"),
      { catalogId: "lucide", name: 3, variant: "default" },
      "github",
      null,
    ]);
    expect(readRecentIcons(raw)).toEqual([icon("a")]);
  });
});
