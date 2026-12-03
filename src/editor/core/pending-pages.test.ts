import { describe, expect, it } from "vitest";
import {
  carryHydratedPages,
  EMPTY_VARIABLE_INDEX,
  hasPendingPages,
  hydratePage,
  pendingPageIds,
  type DocumentState,
  type PageState,
  type StoredNode,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import { diffDocuments, UnloadedBaselineError } from "@/editor/core/ops";
import type { PageRow } from "@/editor/core/records";
import { reduceCommand } from "@/editor/core/reducer";
import { loadProject } from "@/editor/core/serializer";
import { createEditorCore } from "@/editor/core/session";
import {
  pageRowsToDocumentState,
  rowsToWireProject,
  wireToPageHydration,
} from "@/editor/core/wire";
import { expectDefined } from "@/editor/core/test-helpers";

function stored(
  id: string,
  parentId: string | null,
  children: readonly string[],
): StoredNode {
  return {
    id,
    kind: "FRAME",
    parentId,
    children,
    version: 0,
    props: { ...DEFAULT_NODE_PROPS, label: id },
  };
}

function loadedPage(id: string, nodes: readonly StoredNode[]): PageState {
  return {
    id,
    status: "loaded",
    name: id,
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    role: "canvas",
    rootIds: nodes
      .filter((node) => node.parentId === null)
      .map((node) => node.id),
    nodes: Object.fromEntries(nodes.map((node) => [node.id, node])),
  };
}

function pendingPage(id: string, rootIds: readonly string[]): PageState {
  return {
    ...loadedPage(id, []),
    status: "pending",
    rootIds,
    nodes: {},
  };
}

function doc(pages: readonly PageState[]): DocumentState {
  return {
    schemaVersion: 1,
    pages,
    currentPageId: expectDefined(pages[0], "first page").id,
    version: 3,
    savedVersion: 2,
    dirty: ["card"],
    variables: EMPTY_VARIABLE_INDEX,
  };
}

const CARD = stored("card", null, ["title"]);
const TITLE = stored("title", "card", []);
const HYDRATION = {
  rootIds: ["card"],
  nodes: { card: CARD, title: TITLE },
};

function pageRow(pageId: string, order: number): PageRow {
  return {
    pageId,
    name: pageId,
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    role: "canvas",
    rootIds: [`${pageId}-root`],
    order,
  };
}

describe("hydratePage", () => {
  it("fills a pending page and keeps version, savedVersion and dirty", () => {
    const before = doc([
      pendingPage("home", ["card"]),
      pendingPage("about", []),
    ]);

    const after = hydratePage(before, "home", HYDRATION);

    const hydrated = expectDefined(after.pages[0], "hydrated page");
    expect(hydrated).toEqual({
      ...before.pages[0],
      status: "loaded",
      rootIds: ["card"],
      nodes: { card: CARD, title: TITLE },
    });
    expect(hydrated.nodes.card).toBe(CARD);
    expect(after.pages[1]).toBe(before.pages[1]);
    expect(after.version).toBe(3);
    expect(after.savedVersion).toBe(2);
    expect(after.dirty).toEqual(["card"]);
    expect(pendingPageIds(after)).toEqual(["about"]);
  });

  it("returns the same doc for a loaded or missing page", () => {
    const loaded = doc([loadedPage("home", [CARD])]);

    expect(hydratePage(loaded, "home", HYDRATION)).toBe(loaded);
    expect(hydratePage(loaded, "missing", HYDRATION)).toBe(loaded);
    expect(hasPendingPages(loaded)).toBe(false);
  });
});

describe("carryHydratedPages", () => {
  it("keeps the pages that were hydrated in the previous baseline", () => {
    const previous = doc([loadedPage("home", [CARD, TITLE])]);
    const next = doc([pendingPage("home", ["card"])]);

    const carried = carryHydratedPages(next, previous);

    const carriedPage = expectDefined(carried.pages[0], "carried page");
    const previousPage = expectDefined(previous.pages[0], "previous page");
    expect(carriedPage.status).toBe("loaded");
    expect(carriedPage.nodes).toBe(previousPage.nodes);
  });
});

describe("diffDocuments with pending pages", () => {
  it("never deletes the nodes of a page the editor hasn't loaded", () => {
    const saved = doc([loadedPage("home", [CARD, TITLE])]);
    const current = doc([pendingPage("home", ["card"])]);

    const ops = diffDocuments(saved, current);

    expect(ops.filter((op) => op.kind === "deleteNode")).toEqual([]);
    expect(ops.filter((op) => op.kind === "upsertNode")).toEqual([]);
  });

  it("refuses to diff a loaded page against a pending saved page", () => {
    const saved = doc([pendingPage("home", ["card"])]);
    const current = doc([loadedPage("home", [CARD, TITLE])]);

    expect(() => diffDocuments(saved, current)).toThrow(UnloadedBaselineError);
  });
});

describe("diffDocuments with pending pages", () => {
  it("keeps the saved rootIds of a page that is pending in the editor", () => {
    const saved = doc([loadedPage("home", [CARD, stored("b", null, [])])]);
    const current = doc([
      {
        ...expectDefined(saved.pages[0], "saved page"),
        status: "pending",
        rootIds: ["card"],
        nodes: {},
      },
    ]);

    expect(diffDocuments(saved, current)).toEqual([]);

    const renamed = reduceCommand(current, {
      kind: "renamePage",
      pageId: "home",
      name: "Landing",
    });
    if (renamed.kind !== "ok") throw new Error("rename was rejected");

    expect(diffDocuments(saved, renamed.doc)).toEqual([
      {
        kind: "upsertPage",
        page: expect.objectContaining({
          pageId: "home",
          name: "Landing",
          rootIds: ["card", "b"],
        }),
      },
    ]);
  });
});

describe("diffDocuments with pending pages", () => {
  it("still saves a rename of a pending page with its rootIds", () => {
    const saved = doc([pendingPage("home", ["card"])]);
    const renamed = reduceCommand(saved, {
      kind: "renamePage",
      pageId: "home",
      name: "Landing",
    });
    if (renamed.kind !== "ok") throw new Error("rename was rejected");

    const ops = diffDocuments(saved, renamed.doc);

    expect(ops).toEqual([
      {
        kind: "upsertPage",
        page: expect.objectContaining({
          pageId: "home",
          name: "Landing",
          rootIds: ["card"],
        }),
      },
    ]);
  });
});

describe("reduceCommand on a pending page", () => {
  const pending = doc([
    pendingPage("home", ["card"]),
    pendingPage("about", []),
  ]);

  it.each([
    { kind: "setPage", pageId: "about" },
    { kind: "deletePage", pageId: "home" },
    { kind: "reorderPage", pageId: "home", index: 1 },
    { kind: "setPageColor", pageId: "home", color: "#ffffff" },
  ] as const)("allows $kind", (command) => {
    expect(reduceCommand(pending, command).kind).toBe("ok");
  });

  it.each([
    { kind: "deleteNodes", pageId: "home", nodeIds: ["card"] },
    { kind: "setProps", pageId: "home", nodeIds: ["card"], props: { x: 10 } },
    {
      kind: "createNode",
      pageId: "home",
      parentId: null,
      index: null,
      node: {
        id: "new",
        kind: "FRAME",
        parentId: null,
        props: DEFAULT_NODE_PROPS,
        children: [],
      },
    },
  ] as const)("rejects $kind with page-not-loaded", (command) => {
    expect(reduceCommand(pending, command)).toEqual({
      kind: "rejected",
      reason: "page-not-loaded",
    });
  });
});

describe("serialize with pending pages", () => {
  it("restores a pending page as pending with its rootIds", () => {
    const original = doc([
      loadedPage("home", [CARD, TITLE]),
      pendingPage("about", ["hero"]),
    ]);

    const restored = loadProject(createEditorCore(original).serialize());
    if (restored.kind !== "ok") throw new Error("restore failed");

    const restoredHome = expectDefined(restored.doc.pages[0], "restored home");
    expect(restoredHome.status).toBe("loaded");
    expect(Object.keys(restoredHome.nodes).toSorted()).toEqual([
      "card",
      "title",
    ]);
    expect(restored.doc.pages[1]).toMatchObject({
      id: "about",
      status: "pending",
      rootIds: ["hero"],
      nodes: {},
    });
  });
});

describe("page rows on the wire", () => {
  it("builds an index of pending pages in order", () => {
    const index = pageRowsToDocumentState(
      [pageRow("second", 1), pageRow("first", 0)],
      "missing",
    );

    expect(index.pages.map((page) => [page.id, page.status])).toEqual([
      ["first", "pending"],
      ["second", "pending"],
    ]);
    expect(expectDefined(index.pages[0], "first page").rootIds).toEqual([
      "first-root",
    ]);
    expect(index.currentPageId).toBe("first");
  });
});

describe("page rows on the wire", () => {
  it("reads one page of the wire as a hydration", () => {
    const wire = rowsToWireProject(
      {
        pages: [{ ...pageRow("home", 0), rootIds: ["card"] }],
        nodes: [
          {
            pageId: "home",
            nodeId: "card",
            parentId: null,
            kind: "FRAME",
            children: [],
            props: { ...DEFAULT_NODE_PROPS, label: "card" },
          },
        ],
      },
      "home",
    );

    const read = wireToPageHydration(wire, "home");

    if (read.kind !== "ok") throw new Error(read.reason);
    expect(read.hydration.rootIds).toEqual(["card"]);
    expect(Object.keys(read.hydration.nodes)).toEqual(["card"]);
    expect(wireToPageHydration(wire, "other")).toEqual({
      kind: "invalid",
      reason: "missing-page",
    });
  });
});
