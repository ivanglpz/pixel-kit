import { describe, expect, it } from "vitest";
import { normalizeQuery, searchIconIndex } from "@/editor/icon-catalogs/search";
import type { IconIndex } from "@/editor/icon-catalogs/types";

const INDEX: IconIndex = {
  catalogs: [
    {
      id: "lucide",
      version: "1.0.0",
      total: 5,
      names: ["arrow", "arrow-right", "big-arrow", "arrow-left", "house"],
    },
    {
      id: "tabler",
      version: "1.0.0",
      total: 2,
      names: ["arrow-up", "home"],
    },
    {
      id: "simple-icons",
      version: "1.0.0",
      total: 2,
      names: ["github", "gitlab"],
    },
  ],
};

describe("normalizeQuery", () => {
  it("trims, lowercases and collapses spaces", () => {
    expect(normalizeQuery("  Arrow   Right ")).toBe("arrow-right");
  });

  it("turns camelCase and underscores into dashes", () => {
    expect(normalizeQuery("ArrowRight")).toBe("arrow-right");
    expect(normalizeQuery("arrow_right")).toBe("arrow-right");
  });

  it("returns null for an empty search", () => {
    expect(normalizeQuery("")).toBeNull();
    expect(normalizeQuery("   ")).toBeNull();
  });
});

describe("searchIconIndex", () => {
  it("ranks exact before prefix before contains, ties by name", () => {
    const [lucide] = searchIconIndex(
      INDEX,
      "arrow",
      { kind: "catalog", catalogId: "lucide" },
      null,
    );
    expect(lucide?.names).toEqual([
      "arrow",
      "arrow-left",
      "arrow-right",
      "big-arrow",
    ]);
    expect(lucide?.total).toBe(4);
  });

  it("groups by catalog of the active tab and caps each group", () => {
    const groups = searchIconIndex(
      INDEX,
      "arrow",
      { kind: "all", group: "icons" },
      2,
    );
    expect(groups).toEqual([
      { catalogId: "lucide", total: 4, names: ["arrow", "arrow-left"] },
      { catalogId: "tabler", total: 1, names: ["arrow-up"] },
    ]);
  });
});

describe("searchIconIndex filters", () => {
  it("respects the logos tab", () => {
    const groups = searchIconIndex(
      INDEX,
      "git",
      { kind: "all", group: "logos" },
      null,
    );
    expect(groups.map((group) => group.catalogId)).toEqual(["simple-icons"]);
  });

  it("omits catalogs without matches", () => {
    expect(
      searchIconIndex(INDEX, "zzz", { kind: "all", group: "icons" }, null),
    ).toEqual([]);
  });

  it("returns every name for an empty search", () => {
    const [tabler] = searchIconIndex(
      INDEX,
      "",
      { kind: "catalog", catalogId: "tabler" },
      null,
    );
    expect(tabler?.names).toEqual(["arrow-up", "home"]);
  });
});
