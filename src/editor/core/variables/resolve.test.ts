import { describe, expect, it } from "vitest";
import {
  buildVariableIndex,
  resolveBinding,
  syncBindings,
} from "@/editor/core/variables/resolve";
import {
  amount,
  color,
  DARK_MODE_ID,
  LIGHT_MODE_ID,
  makeCollection,
  makeDoc,
  makeNode,
  makePage,
  makeVariable,
} from "@/editor/core/variables/test-fixtures";
import type { Variable } from "@/editor/core/variables/types";
import { expectDefined } from "@/editor/core/test-helpers";

const LIME = makeVariable("lime", "brand/lime", "color", {
  [LIGHT_MODE_ID]: color("#a3e635"),
  [DARK_MODE_ID]: color("#65a30d"),
});

const GAP = makeVariable("gap", "space/gap", "number", {
  [LIGHT_MODE_ID]: amount(8),
});

const HEADING = makeVariable("heading", "text/heading", "textStyle", {
  [LIGHT_MODE_ID]: {
    kind: "textStyle",
    value: { fontFamily: "Inter", fontSize: 32, fontWeight: "700" },
  },
  [DARK_MODE_ID]: {
    kind: "textStyle",
    value: { fontFamily: "Inter", fontSize: 32, fontWeight: "700" },
  },
});

const GONE: Variable = { ...LIME, id: "gone", deletedAt: "2026-11-29" };

const COLLECTION = makeCollection([LIME, GAP, HEADING, GONE]);
const INDEX = buildVariableIndex([COLLECTION]);

describe("resolveBinding", () => {
  it("returns the value of the page's mode", () => {
    expect(
      resolveBinding(
        INDEX,
        { prop: "fillColor", variableId: "lime" },
        DARK_MODE_ID,
      ),
    ).toEqual({ kind: "ok", value: color("#65a30d") });
  });

  it("falls back to the default mode when the mode has no value", () => {
    expect(
      resolveBinding(INDEX, { prop: "gap", variableId: "gap" }, DARK_MODE_ID),
    ).toEqual({ kind: "ok", value: amount(8) });
  });

  it("returns missing for a deleted or absent variable", () => {
    expect(
      resolveBinding(INDEX, { prop: "fillColor", variableId: "gone" }, null),
    ).toEqual({ kind: "missing", name: "brand/lime" });
    expect(
      resolveBinding(INDEX, { prop: "fillColor", variableId: "nope" }, null),
    ).toEqual({ kind: "missing", name: null });
  });

  it("returns missing when the variable type doesn't fit the prop", () => {
    expect(
      resolveBinding(INDEX, { prop: "gap", variableId: "lime" }, null),
    ).toEqual({ kind: "missing", name: "brand/lime" });
  });
});

describe("syncBindings", () => {
  it("rewrites only the nodes whose literal differs and keeps the others' identity", () => {
    const stale = makeNode("stale", null, [], {
      fillColor: "#ffffff",
      bindings: [{ prop: "fillColor", variableId: "lime" }],
    });
    const fresh = makeNode("fresh", null, [], {
      fillColor: "#a3e635",
      bindings: [{ prop: "fillColor", variableId: "lime" }],
    });
    const plain = makeNode("plain", null, [], { fillColor: "#000000" });
    const doc = makeDoc(
      [makePage("page", [stale, fresh, plain])],
      [COLLECTION],
    );

    const result = syncBindings(doc, "page", null);
    const page = expectDefined(result.doc.pages[0], "first page");

    expect(result.changed).toEqual(["stale"]);
    expect(expectDefined(page.nodes.stale, "stale node").props.fillColor).toBe(
      "#a3e635",
    );
    expect(page.nodes.fresh).toBe(fresh);
    expect(page.nodes.plain).toBe(plain);
  });

  it("leaves the literal untouched for a missing reference", () => {
    const broken = makeNode("broken", null, [], {
      fillColor: "#123456",
      bindings: [{ prop: "fillColor", variableId: "gone" }],
    });
    const doc = makeDoc([makePage("page", [broken])], [COLLECTION]);

    const result = syncBindings(doc, "page", null);

    expect(result.doc).toBe(doc);
    expect(result.changed).toEqual([]);
  });
});

describe("syncBindings", () => {
  it("writes fontFamily, fontSize and fontWeight together for a text style", () => {
    const title = makeNode(
      "title",
      null,
      [],
      {
        fontFamily: "Roboto",
        fontSize: 12,
        fontWeight: "normal",
        bindings: [{ prop: "textStyle", variableId: "heading" }],
      },
      "TEXT",
    );
    const doc = makeDoc([makePage("page", [title])], [COLLECTION]);

    const synced = syncBindings(doc, "page", ["title"]).doc;
    const props = expectDefined(
      expectDefined(synced.pages[0], "first page").nodes.title,
      "title node",
    ).props;

    expect([props.fontFamily, props.fontSize, props.fontWeight]).toEqual([
      "Inter",
      32,
      "700",
    ]);
  });
});
