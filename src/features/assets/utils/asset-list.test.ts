import { describe, expect, it } from "vitest";
import {
  assetSelectionReducer,
  buildAssetListUrl,
  buildOrganizationAssetsHref,
  DEFAULT_ASSET_LIST_FILTERS,
  EMPTY_ASSET_SELECTION,
  filterAssets,
  keepVisibleSelection,
  mergeAssetPages,
  parseAssetListUrl,
  resolveAssetTotals,
  resolveOrganizationAssetLookup,
  resolveOrganizationGate,
  resolveOrganizationAssetsStatus,
  prependAssetToPages,
  removeAssetsFromPages,
  resolveAssetListStatus,
  sortAssets,
  toAssetIdBatches,
  uniqueIds,
} from "./asset-list";
import type { AssetListPage, AssetSummary } from "@/domain/assets";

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

  it("leaves out the deleted ids once they are removed from the pages", () => {
    const data = {
      pages: [page([asset("new"), asset("a")]), page([asset("a"), asset("b")])],
    };
    const merged = mergeAssetPages(removeAssetsFromPages(data, ["a"]).pages);
    expect(ids(merged)).toEqual(["new", "b"]);
  });
});

describe("prependAssetToPages", () => {
  it("puts the uploaded asset first and updates the totals", () => {
    const data = { pages: [page([asset("a")])], pageParams: [0] };
    const next = prependAssetToPages(data, asset("new", { sizeBytes: 50 }));

    expect(next.pages.map((entry) => ids(entry.items))).toEqual([["new", "a"]]);
    expect(next.pages.map((entry) => entry.total)).toEqual([2]);
    expect(next.pages.map((entry) => entry.totalBytes)).toEqual([1050]);
    expect(next.pageParams).toBe(data.pageParams);
    expect(data.pages.map((entry) => ids(entry.items))).toEqual([["a"]]);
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

const PROJECT_ID = "64b7f0c2a1b2c3d4e5f60718";
const USER_ID = "64b7f0c2a1b2c3d4e5f60719";

describe("parseAssetListUrl and buildAssetListUrl", () => {
  it("round-trips every filter through the URL query", () => {
    const filters = {
      q: "hero",
      projectId: PROJECT_ID,
      type: "png" as const,
      uploadedBy: USER_ID,
      usage: "unused" as const,
      sort: "largest" as const,
      view: "list" as const,
    };
    const query = buildAssetListUrl(filters);

    expect(query).toEqual({
      q: "hero",
      project: PROJECT_ID,
      type: "png",
      by: USER_ID,
      usage: "unused",
      sort: "largest",
      view: "list",
    });
    expect(parseAssetListUrl(query)).toEqual(filters);
  });

  it("does not write default values", () => {
    expect(buildAssetListUrl(DEFAULT_ASSET_LIST_FILTERS)).toEqual({});
    expect(
      buildAssetListUrl({ ...DEFAULT_ASSET_LIST_FILTERS, q: "  " }),
    ).toEqual({});
  });
});

describe("parseAssetListUrl fallbacks", () => {
  it("falls back to the default for invalid values", () => {
    expect(
      parseAssetListUrl({
        sort: "foo",
        usage: "maybe",
        project: "not-an-id",
        by: "42",
        type: "svg",
        view: "table",
      }),
    ).toEqual(DEFAULT_ASSET_LIST_FILTERS);
  });

  it("falls back to the default for repeated params", () => {
    expect(
      parseAssetListUrl({
        q: ["a", "b"],
        project: [PROJECT_ID, PROJECT_ID],
        sort: ["name", "oldest"],
      }),
    ).toEqual(DEFAULT_ASSET_LIST_FILTERS);
  });

  it("reads an empty query as the defaults", () => {
    expect(parseAssetListUrl({})).toEqual(DEFAULT_ASSET_LIST_FILTERS);
  });
});

const ordered = ["a", "b", "c", "d", "e"];

describe("assetSelectionReducer", () => {
  it("toggles one id and moves the anchor to it", () => {
    const selected = assetSelectionReducer(EMPTY_ASSET_SELECTION, {
      kind: "toggle",
      id: "b",
    });
    expect(selected).toEqual({ ids: ["b"], anchorId: "b" });
    expect(
      assetSelectionReducer(selected, { kind: "toggle", id: "b" }).ids,
    ).toEqual([]);
  });

  it("selects the range between the anchor and the clicked id in both directions", () => {
    const anchored = assetSelectionReducer(EMPTY_ASSET_SELECTION, {
      kind: "toggle",
      id: "b",
    });
    expect(
      assetSelectionReducer(anchored, {
        kind: "select-range",
        id: "d",
        orderedIds: ordered,
      }).ids,
    ).toEqual(["b", "c", "d"]);

    const fromEnd = assetSelectionReducer(EMPTY_ASSET_SELECTION, {
      kind: "toggle",
      id: "e",
    });
    expect(
      assetSelectionReducer(fromEnd, {
        kind: "select-range",
        id: "c",
        orderedIds: ordered,
      }).ids,
    ).toEqual(["e", "c", "d"]);
  });
});

describe("assetSelectionReducer clearing and anchors", () => {
  it("behaves like a toggle when there is no anchor in the list", () => {
    expect(
      assetSelectionReducer(EMPTY_ASSET_SELECTION, {
        kind: "select-range",
        id: "c",
        orderedIds: ordered,
      }),
    ).toEqual({ ids: ["c"], anchorId: "c" });
  });

  it("selects all, replaces and clears", () => {
    const all = assetSelectionReducer(EMPTY_ASSET_SELECTION, {
      kind: "select-all",
      ids: ordered,
    });
    expect(all.ids).toEqual(ordered);
    expect(
      assetSelectionReducer(all, { kind: "replace", ids: ["c", "c", "a"] }),
    ).toEqual({ ids: ["c", "a"], anchorId: null });
    expect(assetSelectionReducer(all, { kind: "clear" })).toEqual(
      EMPTY_ASSET_SELECTION,
    );
  });

  it("does not mutate the previous state", () => {
    const state = { ids: ["a"], anchorId: "a" };
    assetSelectionReducer(state, { kind: "toggle", id: "b" });
    expect(state).toEqual({ ids: ["a"], anchorId: "a" });
  });
});

describe("keepVisibleSelection", () => {
  it("keeps only the selected ids that are still listed", () => {
    expect(keepVisibleSelection(["a", "x", "c"], ["a", "b", "c"])).toEqual([
      "a",
      "c",
    ]);
  });
});

describe("resolveOrganizationGate", () => {
  const base = { isReady: true, isPending: false, isError: false };

  it("waits for the route and the organizations before deciding", () => {
    expect(
      resolveOrganizationGate({ ...base, isReady: false, isFound: false }),
    ).toBe("loading");
    expect(
      resolveOrganizationGate({ ...base, isPending: true, isFound: false }),
    ).toBe("loading");
  });

  it("[B1] reports an unknown or foreign organization as not found", () => {
    expect(resolveOrganizationGate({ ...base, isFound: false })).toBe(
      "not-found",
    );
    expect(
      resolveOrganizationGate({ ...base, isError: true, isFound: false }),
    ).toBe("error");
    expect(resolveOrganizationGate({ ...base, isFound: true })).toBe("ready");
  });
});

describe("resolveOrganizationAssetsStatus", () => {
  const base = {
    isPending: false,
    isError: false,
    loadedCount: 0,
    visibleCount: 0,
    hasMorePages: false,
    hasFilters: false,
  };

  it("tells an empty organization from filters without results", () => {
    expect(resolveOrganizationAssetsStatus(base)).toBe("empty");
    expect(resolveOrganizationAssetsStatus({ ...base, hasFilters: true })).toBe(
      "no-results",
    );
  });
});

describe("resolveAssetTotals", () => {
  const listed = {
    ...page([asset("a"), asset("b")]),
    total: 10,
    totalBytes: 9000,
  };

  it("uses the server totals without a search", () => {
    expect(
      resolveAssetTotals({ pages: [listed], visibleAssets: [], query: " " }),
    ).toEqual({ count: 10, bytes: 9000 });
  });

  it("counts the visible assets while searching", () => {
    expect(
      resolveAssetTotals({
        pages: [listed],
        visibleAssets: [asset("a", { sizeBytes: 300 })],
        query: "a",
      }),
    ).toEqual({ count: 1, bytes: 300 });
  });

  it("returns null before the first page", () => {
    expect(
      resolveAssetTotals({ pages: [], visibleAssets: [], query: "" }),
    ).toBeNull();
  });
});

describe("resolveOrganizationAssetLookup", () => {
  const found = { kind: "found" as const, asset: asset("a") };

  it("finds an asset whose project belongs to the organization", () => {
    expect(
      resolveOrganizationAssetLookup({
        fetched: found,
        isError: false,
        projectIds: ["p1"],
      }),
    ).toEqual(found);
  });

  it("hides an asset from a project of another organization as not found", () => {
    expect(
      resolveOrganizationAssetLookup({
        fetched: found,
        isError: false,
        projectIds: ["p2"],
      }),
    ).toEqual({ kind: "not-found" });
  });
});

describe("resolveOrganizationAssetLookup pending and failed requests", () => {
  const found = { kind: "found" as const, asset: asset("a") };

  it("waits for both requests and reports errors", () => {
    expect(
      resolveOrganizationAssetLookup({
        fetched: null,
        isError: false,
        projectIds: ["p1"],
      }),
    ).toEqual({ kind: "loading" });
    expect(
      resolveOrganizationAssetLookup({
        fetched: found,
        isError: false,
        projectIds: null,
      }),
    ).toEqual({ kind: "loading" });
    expect(
      resolveOrganizationAssetLookup({
        fetched: null,
        isError: true,
        projectIds: null,
      }),
    ).toEqual({ kind: "error" });
    expect(
      resolveOrganizationAssetLookup({
        fetched: { kind: "not-found" },
        isError: false,
        projectIds: null,
      }),
    ).toEqual({ kind: "not-found" });
  });
});

const FIRST_ID = "64b7f0c2a1b2c3d4e5f60718";
const SECOND_ID = "64b7f0c2a1b2c3d4e5f60719";

describe("buildOrganizationAssetsHref", () => {
  it("builds the bare path without filters or asset", () => {
    expect(buildOrganizationAssetsHref(FIRST_ID, null, null)).toBe(
      `/app/${FIRST_ID}/assets`,
    );
    expect(
      buildOrganizationAssetsHref(FIRST_ID, DEFAULT_ASSET_LIST_FILTERS, null),
    ).toBe(`/app/${FIRST_ID}/assets`);
  });

  it("writes the filters that differ from the defaults and the asset", () => {
    expect(
      buildOrganizationAssetsHref(
        FIRST_ID,
        { ...DEFAULT_ASSET_LIST_FILTERS, q: "logo", usage: "unused" },
        SECOND_ID,
      ),
    ).toBe(`/app/${FIRST_ID}/assets?q=logo&usage=unused&asset=${SECOND_ID}`);
  });
});
