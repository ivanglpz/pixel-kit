import { describe, expect, it } from "vitest";
import type { NodeRow, PageRow, ProjectRows } from "@/editor/core/records";
import { rowsToPages } from "@/editor/core/records";
import { parseNodeProps } from "@/editor/core/schema";
import {
  loadProjectJson,
  serializeProjectJson,
} from "@/editor/core/serializer";
import type { NodeKind } from "@/editor/core/types";
import {
  jsonToRowsRead,
  rowsToDocumentState,
  rowsToWireProject,
  wirePageToPageData,
  wireToDocument,
} from "@/editor/core/wire";

function pageRow(pageId: string, rootIds: readonly string[], order: number) {
  const row: PageRow = {
    pageId,
    name: `Page ${pageId}`,
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 0.5, y: 0.5 }, position: { x: -120, y: 40 } },
    variableModeId: order === 0 ? "dark" : null,
    rootIds,
    order,
  };
  return row;
}

function nodeRow(
  pageId: string,
  nodeId: string,
  kind: NodeKind,
  children: readonly string[],
  state: Readonly<Record<string, unknown>>,
) {
  const row: NodeRow = {
    pageId,
    nodeId,
    kind,
    parentId: null,
    children,
    props: parseNodeProps({ label: nodeId, ...state }),
  };
  return row;
}

const ROWS: ProjectRows = {
  pages: [pageRow("p2", ["loop"], 1), pageRow("p1", ["card", "path"], 0)],
  nodes: [
    nodeRow("p1", "card", "FRAME", ["title", "missing", "photo"], {
      x: 10,
      width: 320,
      isLayout: true,
      gap: 8,
      bindings: [{ prop: "fillColor", variableId: "surface" }],
    }),
    nodeRow("p1", "title", "TEXT", [], { text: "Hola", fontSize: 32 }),
    nodeRow("p1", "photo", "IMAGE", ["icon"], {
      image: { src: "/a.png", width: 10, height: 20, name: "a.png" },
    }),
    nodeRow("p1", "icon", "ICON", [], { rotation: 90 }),
    nodeRow("p1", "path", "DRAW", [], { points: [0, 0, 5, 5] }),
    nodeRow("p1", "orphan", "FRAME", [], { x: 999 }),
    nodeRow("p2", "loop", "FRAME", ["inner"], {}),
    nodeRow("p2", "inner", "FRAME", ["loop"], { y: 7 }),
    nodeRow("gone", "stray", "TEXT", [], {}),
  ],
};

function throughJson(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

function oldPathDocument(rows: ProjectRows, currentPageId: string | null) {
  const loaded = loadProjectJson(
    serializeProjectJson(rowsToDocumentState(rows, currentPageId)),
  );
  if (loaded.kind === "invalid") throw new Error(loaded.reason);
  return loaded.doc;
}

describe("rowsToWireProject + wireToDocument", () => {
  it("builds the same document as the serialized JSON path", () => {
    const loaded = wireToDocument(throughJson(rowsToWireProject(ROWS, "p2")));

    expect(loaded.kind).toBe("ok");
    if (loaded.kind !== "ok") return;
    expect(loaded.dropped).toEqual([]);
    expect(loaded.doc).toEqual(oldPathDocument(ROWS, "p2"));
    expect(loaded.doc.currentPageId).toBe("p2");
  });

  it("leaves out orphans, cycles and rows of pages that do not exist", () => {
    const loaded = wireToDocument(throughJson(rowsToWireProject(ROWS, "p1")));

    expect(loaded.kind).toBe("ok");
    if (loaded.kind !== "ok") return;
    const [first, second] = loaded.doc.pages;
    expect(Object.keys(first.nodes).toSorted()).toEqual([
      "card",
      "icon",
      "path",
      "photo",
      "title",
    ]);
    expect(Object.keys(second.nodes).toSorted()).toEqual(["inner", "loop"]);
    expect(second.nodes.inner.children).toEqual([]);
  });

  it("falls back to the first page when the current page does not exist", () => {
    const loaded = wireToDocument(throughJson(rowsToWireProject(ROWS, "nope")));

    expect(loaded.kind).toBe("ok");
    if (loaded.kind !== "ok") return;
    expect(loaded.doc.currentPageId).toBe("p1");
    expect(loaded.doc).toEqual(oldPathDocument(ROWS, "nope"));
  });

  it("sends only the props that differ from the stored defaults", () => {
    const wire = rowsToWireProject(ROWS, "p1");
    const icon = wire.pages[0].nodes.find((node) => node.id === "icon");

    expect(icon?.props).toEqual({ label: "icon", rotation: 90 });
  });

  it("rejects a payload in another format", () => {
    expect(wireToDocument({ format: "tree", pages: [] })).toEqual({
      kind: "invalid",
      reason: "unsupported-version",
    });
    expect(wireToDocument("rows-v1")).toEqual({
      kind: "invalid",
      reason: "not-an-object",
    });
  });
});

describe("wirePageToPageData", () => {
  it("builds one page without the others", () => {
    const page = throughJson(rowsToWireProject(ROWS, "p1").pages[1]);

    expect(wirePageToPageData(page)).toEqual(rowsToPages(ROWS)[1]);
    expect(wirePageToPageData({ nodes: [] })).toBeNull();
  });
});

describe("jsonToRowsRead", () => {
  it("opens a legacy project like the client parse, dropped count included", () => {
    const json = serializeProjectJson(rowsToDocumentState(ROWS, "p2")).replace(
      '"SHAPES":{"LIST":[',
      '"SHAPES":{"LIST":[{"state":{"tool":"FRAME"}},',
    );
    const legacy = loadProjectJson(json);
    const read = jsonToRowsRead(json);

    expect(legacy.kind).toBe("ok");
    expect(read.kind).toBe("ok");
    if (legacy.kind !== "ok" || read.kind !== "ok") return;
    expect(legacy.dropped).toHaveLength(1);
    expect(read.droppedCount).toBe(1);
    const loaded = wireToDocument(
      throughJson(rowsToWireProject(read.rows, read.currentPageId)),
    );
    expect(loaded.kind).toBe("ok");
    if (loaded.kind !== "ok") return;
    expect(read.droppedCount + loaded.dropped.length).toBe(
      legacy.dropped.length,
    );
    expect(loaded.doc).toEqual(legacy.doc);
  });

  it("reports unreadable JSON", () => {
    expect(jsonToRowsRead("{").kind).toBe("unreadable");
  });
});
