import { describe, expect, it } from "vitest";
import type { AssetUsage } from "@/utils/assets";
import {
  describeAssetUsage,
  mergeAssetUsage,
  resolveAssetDeleteState,
} from "@/utils/assetUsageView";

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

describe("describeAssetUsage", () => {
  it("says when nothing uses the image", () => {
    expect(describeAssetUsage(unused, "p1")).toBe("Not used in any project.");
  });

  it("names this project when it is the only one", () => {
    const usage: AssetUsage = {
      assetId: "a1",
      layerCount: 1,
      projects: [{ _id: "p1", name: "Open", layerCount: 1 }],
    };
    expect(describeAssetUsage(usage, "p1")).toBe(
      "Used in 1 layer in this project",
    );
    expect(describeAssetUsage(usage, "p9")).toBe("Used in 1 layer in Open");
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
    expect(describeAssetUsage(usage, "p1")).toBe(
      "Used in 4 layers across 2 projects",
    );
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
