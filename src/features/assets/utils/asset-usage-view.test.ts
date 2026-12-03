import { describe, expect, it } from "vitest";
import type { AssetUsage } from "@/domain/assets";
import {
  hasDeletionFailure,
  mergeAssetUsage,
  resolveAssetDeleteState,
  summarizeAssetDeletion,
  summarizeAssetUsage,
  summarizeSeveralAssetsUsage,
  sumProjectUsage,
  toAssetDeletionBatches,
} from "./asset-usage-view";

const unused: AssetUsage = { assetId: "a1", layerCount: 0, projects: [] };

describe("mergeAssetUsage", () => {
  it("replaces the open project's saved count with the live one", () => {
    const server: AssetUsage = {
      assetId: "a1",
      layerCount: 5,
      projects: [
        { _id: "p1", name: "Open", layerCount: 2 },
        { _id: "p2", name: "Other", layerCount: 3 },
      ],
    };
    const merged = mergeAssetUsage(server, {
      projectId: "p1",
      projectName: "Open",
      layerCount: 4,
    });

    expect(merged.layerCount).toBe(7);
    expect(merged.projects).toEqual([
      { _id: "p1", name: "Open", layerCount: 4 },
      { _id: "p2", name: "Other", layerCount: 3 },
    ]);
    expect(server.layerCount).toBe(5);
  });

  it("drops the open project when its unsaved changes removed every layer", () => {
    const server: AssetUsage = {
      assetId: "a1",
      layerCount: 2,
      projects: [{ _id: "p1", name: "Open", layerCount: 2 }],
    };
    const merged = mergeAssetUsage(server, {
      projectId: "p1",
      projectName: "Open",
      layerCount: 0,
    });

    expect(merged).toEqual(unused);
  });
});

describe("summarizeAssetUsage", () => {
  it("says when nothing uses the image", () => {
    expect(summarizeAssetUsage(unused, "p1")).toEqual({ kind: "unused" });
  });

  it("names this project when it is the only one", () => {
    const usage: AssetUsage = {
      assetId: "a1",
      layerCount: 1,
      projects: [{ _id: "p1", name: "Open", layerCount: 1 }],
    };
    expect(summarizeAssetUsage(usage, "p1")).toEqual({
      kind: "one-project",
      layerCount: 1,
      projectName: null,
    });
    expect(summarizeAssetUsage(usage, "p9")).toEqual({
      kind: "one-project",
      layerCount: 1,
      projectName: "Open",
    });
  });

  it("sums layers across several projects", () => {
    const usage: AssetUsage = {
      assetId: "a1",
      layerCount: 4,
      projects: [
        { _id: "p1", name: "Open", layerCount: 3 },
        { _id: "p2", name: "Other", layerCount: 1 },
      ],
    };
    expect(summarizeAssetUsage(usage, "p1")).toEqual({
      kind: "several-projects",
      layerCount: 4,
      projectCount: 2,
    });
  });
});

describe("resolveAssetDeleteState", () => {
  const used: AssetUsage = {
    assetId: "a2",
    layerCount: 1,
    projects: [{ _id: "p1", name: "Open", layerCount: 1 }],
  };

  it("denies roles that can't write assets", () => {
    expect(
      resolveAssetDeleteState({ canWrite: false, usages: [used] }),
    ).toEqual({ kind: "denied", reason: "not-manager" });
  });

  it("waits for the usage before allowing", () => {
    expect(resolveAssetDeleteState({ canWrite: true, usages: null })).toEqual({
      kind: "checking-usage",
    });
  });

  it("splits used and unused ids", () => {
    expect(
      resolveAssetDeleteState({ canWrite: true, usages: [unused, used] }),
    ).toEqual({ kind: "allowed", usedIds: ["a2"], unusedIds: ["a1"] });
  });
});

const secondUsage: AssetUsage = {
  assetId: "a2",
  layerCount: 4,
  projects: [{ _id: "p1", name: "Landing", layerCount: 4 }],
};

describe("sumProjectUsage and summarizeSeveralAssetsUsage", () => {
  const usages: readonly AssetUsage[] = [
    {
      assetId: "a1",
      layerCount: 5,
      projects: [
        { _id: "p1", name: "Landing", layerCount: 2 },
        { _id: "p2", name: "Blog", layerCount: 3 },
      ],
    },
    secondUsage,
    unused,
  ];

  it("adds the layers of every asset per project", () => {
    expect(sumProjectUsage(usages)).toEqual([
      { _id: "p1", name: "Landing", layerCount: 6 },
      { _id: "p2", name: "Blog", layerCount: 3 },
    ]);
  });

  it("summarizes how many of the assets are used and where", () => {
    expect(summarizeSeveralAssetsUsage(usages)).toEqual({
      kind: "used",
      usedCount: 2,
      layerCount: 9,
      projectCount: 2,
      projectName: "Landing",
    });
    expect(summarizeSeveralAssetsUsage([secondUsage, unused])).toEqual({
      kind: "used",
      usedCount: 1,
      layerCount: 4,
      projectCount: 1,
      projectName: "Landing",
    });
  });
});

describe("summarizeAssetDeletion", () => {
  it("counts missing assets as deleted and forbidden ones as failed", () => {
    expect(
      summarizeAssetDeletion([
        {
          kind: "fulfilled",
          results: [
            { assetId: "a", kind: "deleted" },
            { assetId: "b", kind: "not-found" },
            { assetId: "c", kind: "forbidden" },
          ],
        },
      ]),
    ).toEqual({
      deletedIds: ["a", "b"],
      failures: [{ assetId: "c", reason: "forbidden" }],
    });
  });

  it("[B1] keeps the deleted batches and fails only the ids of a rejected batch", () => {
    const summary = summarizeAssetDeletion([
      { kind: "fulfilled", results: [{ assetId: "a", kind: "deleted" }] },
      { kind: "rejected", assetIds: ["b", "c"] },
    ]);
    expect(summary).toEqual({
      deletedIds: ["a"],
      failures: [
        { assetId: "b", reason: "server" },
        { assetId: "c", reason: "server" },
      ],
    });
    expect(hasDeletionFailure(summary, "server")).toBe(true);
    expect(hasDeletionFailure(summary, "forbidden")).toBe(false);
  });
});

describe("summarizeAssetDeletion batches", () => {
  it("[B1] pairs each settled request with the ids it tried to delete", () => {
    expect(
      toAssetDeletionBatches(
        [["a"], ["b", "c"]],
        [
          { status: "fulfilled", value: [{ assetId: "a", kind: "deleted" }] },
          { status: "rejected", reason: new Error("boom") },
        ],
      ),
    ).toEqual([
      { kind: "fulfilled", results: [{ assetId: "a", kind: "deleted" }] },
      { kind: "rejected", assetIds: ["b", "c"] },
    ]);
  });
});
