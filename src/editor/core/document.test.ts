import { describe, expect, it, vi } from "vitest";
import {
  applyNodeChanges,
  clearDirty,
  createDocumentState,
  getCurrentPage,
  getNode,
} from "./document";
import { DEFAULT_NODE_PROPS } from "./factory";
import { createStore, nodeTopic } from "./store";
import type { NodeTree, ProjectDocument } from "./types";

function tree(id: string, children: readonly NodeTree[] = []): NodeTree {
  return {
    id,
    kind: "FRAME",
    parentId: null,
    props: DEFAULT_NODE_PROPS,
    children: children.map((child) => ({ ...child, parentId: id })),
  };
}

const PROJECT: ProjectDocument = {
  schemaVersion: 1,
  currentPageId: "p1",
  pages: [
    {
      id: "p1",
      name: "Page",
      color: "#fff",
      isVisible: true,
      viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
      roots: [tree("root", [tree("a", [tree("a1")]), tree("b")])],
    },
  ],
};

describe("createDocumentState", () => {
  it("aplana el árbol por id con la lista de hijos", () => {
    const page = getCurrentPage(createDocumentState(PROJECT));

    expect(page?.rootIds).toEqual(["root"]);
    expect(Object.keys(page?.nodes ?? {})).toEqual(["root", "a", "a1", "b"]);
    expect(page && getNode(page, "root")?.children).toEqual(["a", "b"]);
    expect(page && getNode(page, "a1")?.parentId).toBe("a");
    expect(page && getNode(page, "missing")).toBeNull();
  });
});

describe("applyNodeChanges", () => {
  it("sube la versión del nodo, marca sucios y conserva la identidad del resto", () => {
    const initial = createDocumentState(PROJECT);
    const before = getCurrentPage(initial);
    const original = before && getNode(before, "a");
    if (before === null || original === null) throw new Error("fixture");

    const next = applyNodeChanges(initial, "p1", {
      upserts: [{ ...original, props: { ...original.props, x: 10 } }],
      removals: [],
      rootIds: null,
    });
    const after = getCurrentPage(next);

    expect(after && getNode(after, "a")?.version).toBe(1);
    expect(after && getNode(after, "a")?.props.x).toBe(10);
    expect(after && getNode(after, "b")).toBe(getNode(before, "b"));
    expect(next.version).toBe(1);
    expect(next.dirty).toEqual(["a"]);
    expect(initial.dirty).toEqual([]);
  });

  it("borra nodos y acumula sin repetir los ids sucios hasta limpiar", () => {
    const initial = createDocumentState(PROJECT);
    const removed = applyNodeChanges(initial, "p1", {
      upserts: [],
      removals: ["a1", "b"],
      rootIds: null,
    });
    const again = applyNodeChanges(removed, "p1", {
      upserts: [],
      removals: ["b"],
      rootIds: null,
    });

    expect(again.dirty).toEqual(["a1", "b"]);
    expect(Object.keys(getCurrentPage(again)?.nodes ?? {})).toEqual([
      "root",
      "a",
    ]);
    expect(clearDirty(again).dirty).toEqual([]);
  });
});

describe("createStore", () => {
  it("avisa una sola vez por topic y solo a quien lo escucha", () => {
    const store = createStore(0);
    const onDoc = vi.fn();
    const onNodeA = vi.fn();
    const onNodeB = vi.fn();
    store.subscribe("doc", onDoc);
    store.subscribe(nodeTopic("a"), onNodeA);
    store.subscribe(nodeTopic("b"), onNodeB);

    store.setState(1, ["doc", nodeTopic("a"), "doc"]);

    expect(store.getState()).toBe(1);
    expect(onDoc).toHaveBeenCalledTimes(1);
    expect(onNodeA).toHaveBeenCalledTimes(1);
    expect(onNodeB).not.toHaveBeenCalled();
  });

  it("deja de avisar al cancelar la suscripción", () => {
    const store = createStore(0);
    const listener = vi.fn();
    const unsubscribe = store.subscribe("selection", listener);

    unsubscribe();
    store.setState(1, ["selection"]);

    expect(listener).not.toHaveBeenCalled();
  });
});
