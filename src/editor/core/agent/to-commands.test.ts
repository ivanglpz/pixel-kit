import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import {
  parseNodeSpec,
  parsePropPatch,
  type NodeDraft,
} from "@/editor/core/agent/node-spec";
import {
  toCommands,
  type AgentOperation,
} from "@/editor/core/agent/to-commands";
import type { DocumentState, PageState } from "@/editor/core/document";
import {
  color,
  makeCollection,
  makeDoc,
  makePage,
  makeVariable,
} from "@/editor/core/variables/test-fixtures";

const PAGE: PageState = {
  id: "page-1",
  status: "loaded",
  name: "Page 1",
  color: "#242424",
  isVisible: true,
  viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
  variableModeId: null,
  role: "canvas",
  rootIds: [],
  nodes: {},
};

const DOC: DocumentState = {
  schemaVersion: 1,
  pages: [PAGE],
  currentPageId: PAGE.id,
  version: 0,
  savedVersion: 0,
  dirty: [],
  variables: EMPTY_VARIABLE_INDEX,
};

function sequentialIds(): () => string {
  const counter = { value: 0 };
  return () => {
    counter.value += 1;
    return `id-${counter.value}`;
  };
}

function draft(raw: unknown): NodeDraft {
  const result = parseNodeSpec(raw, "node");
  if (result.kind !== "ok") throw new Error(result.message);
  return result.draft;
}

function run(operations: readonly AgentOperation[]) {
  return toCommands(DOC, {
    pageId: null,
    operations,
    resources: { images: {}, icons: {} },
    createId: sequentialIds(),
  });
}

describe("toCommands", () => {
  it("resolves a $ref to the id created earlier in the batch", () => {
    const result = run([
      {
        kind: "create",
        ref: "card",
        parent: null,
        index: null,
        node: draft({ kind: "FRAME" }),
      },
      {
        kind: "update",
        target: "$card",
        props: { fillColor: "#ff0000" },
        variables: [],
      },
    ]);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.created).toEqual({ card: "id-1" });
    expect(result.commands[1]).toEqual({
      kind: "setProps",
      pageId: PAGE.id,
      nodeIds: ["id-1"],
      props: { fillColor: "#ff0000" },
    });
  });

  it("returns the operation index for an unknown $ref", () => {
    const result = run([
      {
        kind: "create",
        ref: "card",
        parent: null,
        index: null,
        node: draft({ kind: "FRAME" }),
      },
      { kind: "delete", targets: ["$missing"] },
    ]);
    expect(result).toEqual({
      kind: "error",
      index: 1,
      reason: "unknown-ref",
      subject: "$missing",
    });
  });

  it("rejects deleting the last page", () => {
    expect(run([{ kind: "delete_page", page: PAGE.id }])).toEqual({
      kind: "error",
      index: 0,
      reason: "last-page",
      subject: null,
    });
  });

  it("[B1] keeps the catalog reference and the color of an ICON", () => {
    const icon = draft({
      kind: "ICON",
      props: { fillColor: "#ff0000" },
      icon: { catalogId: "mdi", name: "home" },
    });
    const result = toCommands(DOC, {
      pageId: null,
      operations: [
        { kind: "create", ref: "icon", parent: null, index: null, node: icon },
        {
          kind: "update",
          target: "$icon",
          props: { fillColor: "#00ff00" },
          variables: [],
        },
      ],
      resources: {
        images: {},
        icons: {
          "mdi:home:default": {
            src: "data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E",
            width: 24,
            height: 24,
            name: "mdi:home",
          },
        },
      },
      createId: sequentialIds(),
    });
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.commands[0]).toMatchObject({
      kind: "createNode",
      node: {
        kind: "ICON",
        props: {
          strokeColor: "#ff0000",
          image: { name: "mdi:home" },
          label: "mdi:home",
        },
      },
    });
    expect(result.commands[1]).toEqual({
      kind: "setProps",
      pageId: PAGE.id,
      nodeIds: ["id-1"],
      props: { fillColor: "#00ff00", strokeColor: "#00ff00" },
    });
  });
});

describe("fontFamily validation", () => {
  it("rejects a family outside the catalog and names search_fonts", () => {
    const result = parseNodeSpec(
      { kind: "TEXT", props: { fontFamily: "Helvetica Neue" } },
      "operations[0].node",
    );
    expect(result.kind).toBe("invalid");
    if (result.kind !== "invalid") return;
    expect(result.path).toBe("operations[0].node.props.fontFamily");
    expect(result.message).toContain("search_fonts");
  });

  it("rejects a family outside the catalog in an update patch", () => {
    const result = parsePropPatch(
      { fontFamily: "Helvetica Neue" },
      "operations[1].props",
    );
    expect(result.kind).toBe("invalid");
    if (result.kind !== "invalid") return;
    expect(result.message).toContain("search_fonts");
  });

  it.each(["Arial", "Fredoka"])("accepts the catalog family %s", (family) => {
    const result = parseNodeSpec(
      { kind: "TEXT", props: { fontFamily: family, fontWeight: "900" } },
      "operations[0].node",
    );
    expect(result.kind).toBe("ok");
  });
});

describe("toCommands with variables", () => {
  const LIME = makeVariable("var-lime", "brand/lime", "color", {
    "mode-light": color("#a3e635"),
    "mode-dark": color("#65a30d"),
  });
  const VARIABLE_DOC = makeDoc(
    [makePage("page-1", [])],
    [makeCollection([LIME])],
  );

  function runWithVariables(operations: readonly AgentOperation[]) {
    return toCommands(VARIABLE_DOC, {
      pageId: null,
      operations,
      resources: { images: {}, icons: {} },
      createId: sequentialIds(),
    });
  }

  it('turns { var: "brand/lime" } on fillColor into createNode + bindVariable with the id', () => {
    const result = runWithVariables([
      {
        kind: "create",
        ref: "card",
        parent: null,
        index: null,
        node: draft({
          kind: "FRAME",
          props: { fillColor: { var: "brand/lime" } },
        }),
      },
    ]);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.commands.map((command) => command.kind)).toEqual([
      "createNode",
      "bindVariable",
    ]);
    expect(result.commands[1]).toEqual({
      kind: "bindVariable",
      pageId: "page-1",
      nodeIds: ["id-1"],
      prop: "fillColor",
      variableId: "var-lime",
    });
  });

  it("rejects an unknown variable name with unknown-variable and the operation index", () => {
    const result = runWithVariables([
      {
        kind: "create",
        ref: "card",
        parent: null,
        index: null,
        node: draft({ kind: "FRAME" }),
      },
      {
        kind: "create",
        ref: null,
        parent: "$card",
        index: null,
        node: draft({ kind: "FRAME", props: { fillColor: { var: "nope" } } }),
      },
    ]);
    expect(result).toEqual({
      kind: "error",
      index: 1,
      reason: "unknown-variable",
      subject: "nope",
    });
  });
});
