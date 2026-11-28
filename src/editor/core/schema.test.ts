import { describe, expect, it } from "vitest";
import { parseProjectDocument, parseProjectJson } from "./schema";

function shape(id: string, state: Record<string, unknown> = {}) {
  return { id, state: { id, tool: "FRAME", children: [], ...state } };
}

function project(list: unknown[], extra: Record<string, unknown> = {}) {
  return {
    DESIGN_MODE: {
      LIST: [
        {
          id: "page-1",
          name: "Page 1",
          color: "#fff",
          isVisible: true,
          SHAPES: { LIST: list },
          VIEWPORT: { SCALE: { x: 2, y: 2 }, POSITION: { x: 5, y: 6 } },
        },
      ],
      ID: "page-1",
    },
    ...extra,
  };
}

describe("parseProjectDocument", () => {
  it("lee un documento sin schemaVersion como la versión actual", () => {
    const result = parseProjectDocument(project([shape("a", { width: 50 })]));

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.document.schemaVersion).toBe(1);
    expect(result.document.currentPageId).toBe("page-1");
    expect(result.document.pages[0].viewport.scale).toEqual({ x: 2, y: 2 });
    expect(result.document.pages[0].roots[0].props.width).toBe(50);
    expect(result.dropped).toEqual([]);
  });

  it("completa con defaults los campos que faltan o tienen otro tipo", () => {
    const result = parseProjectDocument(
      project([shape("a", { width: "x", flexDirection: "diagonal" })]),
    );

    if (result.kind !== "ok") throw new Error("expected ok");
    const { props } = result.document.pages[0].roots[0];
    expect(props.width).toBe(100);
    expect(props.flexDirection).toBe("row");
    expect(props.sourceShapeId).toBeNull();
  });

  it("descarta los nodos inválidos uno por uno y conserva el resto", () => {
    const result = parseProjectDocument(
      project([
        shape("ok-root", {
          children: [shape("bad-tool", { tool: "CIRCLE" }), shape("ok-child")],
        }),
        "garbage",
        { id: "no-state" },
      ]),
    );

    if (result.kind !== "ok") throw new Error("expected ok");
    const [root] = result.document.pages[0].roots;
    expect(result.document.pages[0].roots).toHaveLength(1);
    expect(root.children.map((child) => child.id)).toEqual(["ok-child"]);
    expect(root.children[0].parentId).toBe("ok-root");
    expect(result.dropped.map((item) => item.reason)).toEqual([
      "unknown-tool",
      "not-an-object",
      "missing-state",
    ]);
  });

  it("rechaza una versión desconocida", () => {
    expect(parseProjectDocument(project([], { schemaVersion: 99 }))).toEqual({
      kind: "invalid",
      reason: "unsupported-version",
    });
  });

  it("convierte los fills legacy en las props actuales", () => {
    const result = parseProjectDocument(
      project([
        shape("a", {
          fills: [{ visible: true, type: "fill", color: "#123456" }],
          strokes: [{ visible: true, color: "#654321" }],
        }),
      ]),
    );

    if (result.kind !== "ok") throw new Error("expected ok");
    const { props } = result.document.pages[0].roots[0];
    expect(props.fillColor).toBe("#123456");
    expect(props.strokeColor).toBe("#654321");
  });

  it("usa la primera página si el id guardado no existe", () => {
    const result = parseProjectDocument({
      DESIGN_MODE: { ...project([]).DESIGN_MODE, ID: "missing" },
    });

    if (result.kind !== "ok") throw new Error("expected ok");
    expect(result.document.currentPageId).toBe("page-1");
  });
});

describe("parseProjectJson", () => {
  it("marca el JSON ilegible como inválido", () => {
    expect(parseProjectJson("{nope")).toEqual({
      kind: "invalid",
      reason: "malformed-json",
    });
    expect(parseProjectJson("[]")).toEqual({
      kind: "invalid",
      reason: "not-an-object",
    });
  });
});
