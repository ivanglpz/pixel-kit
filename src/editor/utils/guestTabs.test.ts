import { describe, expect, it } from "vitest";
import {
  closeGuestTab,
  openGuestTab,
  pruneGuestTabs,
} from "@/editor/utils/guestTabs";

describe("openGuestTab", () => {
  it("adds the tab once", () => {
    const opened = openGuestTab(openGuestTab([], "a"), "a");

    expect(opened).toEqual(["a"]);
    expect(openGuestTab(opened, "b")).toEqual(["a", "b"]);
  });
});

describe("closeGuestTab", () => {
  it("moves to the neighbor when the active tab closes", () => {
    expect(closeGuestTab(["a", "b", "c"], "b", "b")).toEqual({
      tabs: ["a", "c"],
      activeId: "c",
    });
    expect(closeGuestTab(["a", "b", "c"], "c", "c")).toEqual({
      tabs: ["a", "b"],
      activeId: "b",
    });
  });

  it("keeps the active tab when another one closes", () => {
    expect(closeGuestTab(["a", "b"], "a", "b")).toEqual({
      tabs: ["b"],
      activeId: "b",
    });
  });

  it("goes to the list when no tab is left", () => {
    expect(closeGuestTab(["a"], "a", "a")).toEqual({
      tabs: [],
      activeId: null,
    });
  });
});

describe("pruneGuestTabs", () => {
  it("drops deleted or imported projects and keeps the order", () => {
    expect(pruneGuestTabs(["c", "a", "b"], ["a", "c"])).toEqual(["c", "a"]);
  });

  it("returns the same list when every tab still exists, so nothing is rewritten", () => {
    const tabs = ["a", "b"];

    expect(pruneGuestTabs(tabs, ["b", "a", "c"])).toBe(tabs);
  });
});
