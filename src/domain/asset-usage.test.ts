import { describe, expect, it } from "vitest";
import { countAssetReferences, summarizeAssetUsage } from "./asset-usage";

const URL_A = "https://cdn.example.com/a.png?v=1";
const URL_B = "https://cdn.example.com/b.png?v=2";

describe("countAssetReferences", () => {
  it("counts IMAGE layers whose src equals the asset url", () => {
    expect(
      countAssetReferences(
        [{ assetId: "a", url: URL_A }],
        [
          { projectId: "p1", kind: "IMAGE", src: URL_A },
          { projectId: "p1", kind: "IMAGE", src: URL_A },
          { projectId: "p1", kind: "IMAGE", src: URL_B },
        ],
      ),
    ).toEqual([{ assetId: "a", projectId: "p1", layerCount: 2 }]);
  });

  it("doesn't count a src that differs only in the query", () => {
    expect(
      countAssetReferences(
        [{ assetId: "a", url: URL_A }],
        [
          {
            projectId: "p1",
            kind: "IMAGE",
            src: "https://cdn.example.com/a.png?v=9",
          },
        ],
      ),
    ).toEqual([]);
  });

  it("ignores ICON and FRAME layers", () => {
    expect(
      countAssetReferences(
        [{ assetId: "a", url: URL_A }],
        [
          { projectId: "p1", kind: "ICON", src: URL_A },
          { projectId: "p1", kind: "FRAME", src: URL_A },
        ],
      ),
    ).toEqual([]);
  });
});

describe("summarizeAssetUsage", () => {
  it("adds the layers of every project", () => {
    expect(
      summarizeAssetUsage(
        ["a"],
        [
          { assetId: "a", projectId: "p1", layerCount: 2 },
          { assetId: "a", projectId: "p2", layerCount: 1 },
        ],
        { p1: "One", p2: "Two" },
      ),
    ).toEqual([
      {
        assetId: "a",
        layerCount: 3,
        projects: [
          { _id: "p1", name: "One", layerCount: 2 },
          { _id: "p2", name: "Two", layerCount: 1 },
        ],
      },
    ]);
  });

  it("gives an unused asset zero layers and no projects", () => {
    expect(summarizeAssetUsage(["b"], [], {})).toEqual([
      { assetId: "b", layerCount: 0, projects: [] },
    ]);
  });
});
