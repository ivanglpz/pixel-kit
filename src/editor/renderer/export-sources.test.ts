import { describe, expect, it } from "vitest";
import type { FontWeight } from "@/editor/core/types";
import type { RenderNode, TextRenderNode } from "@/editor/core/scene";
import { exportSourcesOf } from "@/editor/renderer/export-sources";

function textNode(
  id: string,
  fontFamily: string,
  fontWeight: FontWeight,
): TextRenderNode {
  return {
    id,
    kind: "TEXT",
    children: [],
    world: [1, 0, 0, 1, 0, 0],
    width: 100,
    height: 20,
    opacity: 1,
    fill: "#000000",
    stroke: null,
    strokeWidth: 0,
    dash: 0,
    radii: [0, 0, 0, 0],
    shadow: null,
    text: "Hello",
    fontFamily,
    fontSize: 16,
    fontWeight,
    align: "left",
    verticalAlign: "top",
  };
}

function frameNode(id: string, children: readonly string[]): RenderNode {
  return {
    id,
    kind: "FRAME",
    children,
    world: [1, 0, 0, 1, 0, 0],
    width: 200,
    height: 200,
    opacity: 1,
    fill: "#ffffff",
    stroke: null,
    strokeWidth: 0,
    dash: 0,
    radii: [0, 0, 0, 0],
    shadow: null,
  };
}

function byId(
  nodes: readonly RenderNode[],
): Readonly<Record<string, RenderNode>> {
  return Object.fromEntries(nodes.map((node) => [node.id, node]));
}

describe("exportSourcesOf", () => {
  it("deduplicates two texts that resolve to the same face", () => {
    const nodes = byId([
      frameNode("frame", ["bold", "numeric"]),
      textNode("bold", "Inter", "bold"),
      textNode("numeric", "Inter", "700"),
    ]);

    const sources = exportSourcesOf(nodes, ["frame"]);

    expect(sources.fontFaces).toEqual([{ family: "Inter", weight: 700 }]);
    expect(sources.unknownFamilies).toEqual([]);
  });

  it("lists a family outside the catalog as unknown", () => {
    const nodes = byId([
      frameNode("frame", ["known", "unknown"]),
      textNode("known", "Fredoka", "900"),
      textNode("unknown", "Comic Sans MS", "400"),
    ]);

    const sources = exportSourcesOf(nodes, ["frame"]);

    expect(sources.fontFaces).toEqual([{ family: "Fredoka", weight: 700 }]);
    expect(sources.unknownFamilies).toEqual(["Comic Sans MS"]);
  });

  it("returns empty font lists for a subtree without texts", () => {
    const nodes = byId([frameNode("frame", ["child"]), frameNode("child", [])]);

    const sources = exportSourcesOf(nodes, ["frame"]);

    expect(sources.fontFaces).toEqual([]);
    expect(sources.unknownFamilies).toEqual([]);
  });
});
