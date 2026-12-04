import { describe, expect, it } from "vitest";
import {
  deletionState,
  describeDeletion,
  existingDeleteTargets,
  type DeletionNode,
  type DeletionPage,
} from "./delete-preview";

function node(label: string, children: readonly string[]): DeletionNode {
  return { kind: "FRAME", props: { label }, children };
}

const PAGE: DeletionPage = {
  nodes: {
    root: node("Screen", ["card", "footer"]),
    card: node("Card", ["title", "price"]),
    title: { kind: "TEXT", props: { label: "Title" }, children: [] },
    price: { kind: "TEXT", props: { label: "Price" }, children: [] },
    footer: node("Footer", []),
  },
};

describe("existingDeleteTargets", () => {
  it("lists targets of delete operations and skips every other kind", () => {
    const targets = existingDeleteTargets([
      { kind: "update" },
      { kind: "delete", targets: ["a", "b"] },
      { kind: "move", targets: ["c"] },
    ]);

    expect(targets).toEqual(["a", "b"]);
  });

  it("skips layers created in the same batch ($ref) and repeated ids", () => {
    const targets = existingDeleteTargets([
      { kind: "delete", targets: ["$draft", "a"] },
      { kind: "delete", targets: ["a", "$other"] },
    ]);

    expect(targets).toEqual(["a"]);
  });

  it("returns nothing when no operation deletes", () => {
    expect(existingDeleteTargets([{ kind: "create" }])).toEqual([]);
  });
});

describe("describeDeletion", () => {
  it("counts the layer and everything nested inside it", () => {
    const preview = describeDeletion(PAGE, ["card"]);

    expect(preview.layers).toEqual([
      { id: "card", kind: "FRAME", name: "Card", nestedLayers: 2 },
    ]);
    expect(preview.totalLayers).toBe(3);
  });

  it("does not count a layer twice when its parent is also deleted", () => {
    const preview = describeDeletion(PAGE, ["card", "title"]);

    expect(preview.totalLayers).toBe(3);
  });

  it("reports ids that are not on the page", () => {
    const preview = describeDeletion(PAGE, ["footer", "ghost"]);

    expect(preview.unknownIds).toEqual(["ghost"]);
    expect(preview.totalLayers).toBe(1);
  });

  it("ignores prototype keys used as ids", () => {
    const preview = describeDeletion(PAGE, ["constructor"]);

    expect(preview.unknownIds).toEqual(["constructor"]);
    expect(preview.layers).toEqual([]);
  });
});

describe("deletionState", () => {
  it("is the same for the same targets in any order", () => {
    expect(deletionState(4, "p1", ["b", "a"])).toBe(
      deletionState(4, "p1", ["a", "b"]),
    );
  });

  it("changes with the rev, the page or the targets", () => {
    const base = deletionState(4, "p1", ["a"]);

    expect(deletionState(5, "p1", ["a"])).not.toBe(base);
    expect(deletionState(4, "p2", ["a"])).not.toBe(base);
    expect(deletionState(4, "p1", ["a", "b"])).not.toBe(base);
  });
});
