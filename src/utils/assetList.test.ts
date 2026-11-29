import { describe, expect, it } from "vitest";
import {
  filterAssets,
  mergeAssetPages,
  prependAssetToPages,
  removeAssetsFromPages,
  resolveAssetListStatus,
  sortAssets,
  toAssetIdBatches,
  uniqueIds,
} from "@/utils/assetList";
import type { AssetListPage, AssetSummary } from "@/utils/assets";

function asset(
  id: string,
  overrides: Partial<AssetSummary> = {},
): AssetSummary {
  return {
    _id: id,
    name: `${id}.png`,
    url: `https://cdn.test/${id}.png`,
    thumbnailUrl: `https://cdn.test/thumb/${id}.png`,
    width: 100,
    height: 100,
    sizeBytes: 1000,
    mimeType: "image/png",
    fileType: "png",
    project: { _id: "p1", name: "Project" },
    uploadedBy: null,
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
    ...overrides,
  };
}

function page(items: readonly AssetSummary[]): AssetListPage {
  return {
    items,
    total: items.length,
    totalBytes: items.reduce((sum, item) => sum + item.sizeBytes, 0),
    nextOffset: null,
  };
}

const ids = (assets: readonly AssetSummary[]) => assets.map((a) => a._id);

describe("filterAssets", () => {
  const assets = [
    asset("a", { name: "Café Logo.png" }),
    asset("b", { name: "hero-banner.jpg" }),
  ];

  it("matches names without case or accents", () => {
    expect(ids(filterAssets(assets, "CAFE"))).toEqual(["a"]);
    expect(ids(filterAssets(assets, "  banner "))).toEqual(["b"]);
  });

  it("returns the same list for an empty query", () => {
    expect(filterAssets(assets, "   ")).toBe(assets);
  });
});

describe("sortAssets", () => {
  const assets = [
    asset("b", {
      name: "beta",
      sizeBytes: 500,
      createdAt: "2026-11-02T00:00:00.000Z",
    }),
    asset("a", {
      name: "Alpha",
      sizeBytes: 900,
      createdAt: "2026-11-01T00:00:00.000Z",
    }),
    asset("c", {
      name: "gamma",
      sizeBytes: 900,
      createdAt: "2026-11-03T00:00:00.000Z",
    }),
  ];

  it("orders by date in both directions", () => {
    expect(ids(sortAssets(assets, "newest"))).toEqual(["c", "b", "a"]);
    expect(ids(sortAssets(assets, "oldest"))).toEqual(["a", "b", "c"]);
  });

  it("orders by name with localeCompare", () => {
    expect(ids(sortAssets(assets, "name"))).toEqual(["a", "b", "c"]);
  });

  it("orders by size and breaks ties by date, then id", () => {
    expect(ids(sortAssets(assets, "largest"))).toEqual(["c", "a", "b"]);
    const twins = [
      asset("y", { sizeBytes: 10 }),
      asset("x", { sizeBytes: 10 }),
    ];
    expect(ids(sortAssets(twins, "largest"))).toEqual(["x", "y"]);
  });

  it("does not mutate the input", () => {
    const before = ids(assets);
    sortAssets(assets, "name");
    expect(ids(assets)).toEqual(before);
  });
});

describe("mergeAssetPages", () => {
  it("keeps the first copy when an upload shifts an asset into the next page", () => {
    const merged = mergeAssetPages([
      page([asset("new"), asset("a")]),
      page([asset("a"), asset("b")]),
    ]);
    expect(ids(merged)).toEqual(["new", "a", "b"]);
  });
});

describe("prependAssetToPages", () => {
  it("puts the uploaded asset first and updates the totals", () => {
    const data = { pages: [page([asset("a")])], pageParams: [0] };
    const next = prependAssetToPages(data, asset("new", { sizeBytes: 50 }));

    expect(ids(next.pages[0].items)).toEqual(["new", "a"]);
    expect(next.pages[0].total).toBe(2);
    expect(next.pages[0].totalBytes).toBe(1050);
    expect(next.pageParams).toBe(data.pageParams);
    expect(ids(data.pages[0].items)).toEqual(["a"]);
  });

  it("does not duplicate an asset that is already listed", () => {
    const data = { pages: [page([asset("a")]), page([asset("new")])] };
    const next = prependAssetToPages(data, asset("new"));
    expect(next.pages.flatMap((p) => ids(p.items))).toEqual(["new", "a"]);
  });
});

describe("removeAssetsFromPages", () => {
  it("drops the deleted ids from every page and discounts the totals on all of them", () => {
    const totals = { total: 3, totalBytes: 3000 };
    const data = {
      pages: [
        { ...page([asset("a"), asset("b")]), ...totals },
        { ...page([asset("c")]), ...totals },
      ],
    };
    const next = removeAssetsFromPages(data, ["b", "c", "missing"]);

    expect(next.pages.map((p) => ids(p.items))).toEqual([["a"], []]);
    expect(next.pages.map((p) => p.total)).toEqual([1, 1]);
    expect(next.pages.map((p) => p.totalBytes)).toEqual([1000, 1000]);
  });
});

describe("uniqueIds", () => {
  it("keeps the first occurrence of each id in order", () => {
    expect(uniqueIds(["b", "a", "b", "c", "a"])).toEqual(["b", "a", "c"]);
  });
});

describe("toAssetIdBatches", () => {
  it("splits ids into batches of 60 without duplicates", () => {
    const many = Array.from({ length: 125 }, (_, index) => `id-${index}`);
    const batches = toAssetIdBatches([...many, "id-0"]);

    expect(batches.map((batch) => batch.length)).toEqual([60, 60, 5]);
    expect(toAssetIdBatches([])).toEqual([]);
  });
});

describe("resolveAssetListStatus", () => {
  const base = {
    isPending: false,
    isError: false,
    loadedCount: 3,
    visibleCount: 3,
    hasMorePages: false,
  };

  it("picks one state for each case", () => {
    expect(resolveAssetListStatus({ ...base, isPending: true })).toBe(
      "loading",
    );
    expect(
      resolveAssetListStatus({ ...base, isError: true, loadedCount: 0 }),
    ).toBe("error");
    expect(
      resolveAssetListStatus({ ...base, loadedCount: 0, visibleCount: 0 }),
    ).toBe("empty");
    expect(resolveAssetListStatus({ ...base, visibleCount: 0 })).toBe(
      "no-results",
    );
    expect(resolveAssetListStatus(base)).toBe("data");
  });

  it("keeps searching while there are pages left to load", () => {
    expect(
      resolveAssetListStatus({ ...base, visibleCount: 0, hasMorePages: true }),
    ).toBe("searching");
  });

  it("keeps showing loaded assets when a later page fails", () => {
    expect(resolveAssetListStatus({ ...base, isError: true })).toBe("data");
  });
});
