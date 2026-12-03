import { describe, expect, it } from "vitest";
import type { DocumentState } from "@/editor/core/document";
import { detachVariableBindings } from "@/editor/core/variables/detach";
import {
  color,
  DARK_MODE_ID,
  LIGHT_MODE_ID,
  makeCollection,
  makeDoc,
  makeNode,
  makePage,
  makeVariable,
} from "@/editor/core/variables/test-fixtures";
import { expectDefined } from "@/editor/core/test-helpers";

const LIME = makeVariable("lime", "brand/lime", "color", {
  [LIGHT_MODE_ID]: color("#a3e635"),
  [DARK_MODE_ID]: color("#65a30d"),
});

function remixSource() {
  const bound = makeNode("card", null, ["title"], {
    fillColor: "#65a30d",
    bindings: [{ prop: "fillColor", variableId: "lime" }],
  });
  const plain = makeNode("title", "card", [], { fillColor: "#111111" }, "TEXT");
  return makeDoc(
    [makePage("page-1", [bound, plain], DARK_MODE_ID)],
    [makeCollection([LIME])],
  );
}

function firstPage(doc: DocumentState) {
  return expectDefined(doc.pages[0], "first page");
}

describe("detachVariableBindings", () => {
  it("drops every binding and keeps the resolved value the node shows", () => {
    const detached = detachVariableBindings(remixSource());
    const card = expectDefined(firstPage(detached).nodes.card, "card");

    expect(card.props.bindings).toEqual([]);
    expect(card.props.fillColor).toBe("#65a30d");
  });

  it("clears the page variable mode and the source organization variables", () => {
    const detached = detachVariableBindings(remixSource());

    expect(firstPage(detached).variableModeId).toBeNull();
    expect(detached.variables.collections).toEqual([]);
  });

  it("keeps the tree shape and the nodes without bindings untouched", () => {
    const source = remixSource();
    const detached = detachVariableBindings(source);

    const detachedPage = firstPage(detached);
    expect(detachedPage.rootIds).toEqual(["card"]);
    expect(expectDefined(detachedPage.nodes.card, "card").children).toEqual([
      "title",
    ]);
    expect(detachedPage.nodes.title).toBe(firstPage(source).nodes.title);
  });

  it("does not mutate the source document", () => {
    const source = remixSource();
    detachVariableBindings(source);

    const sourcePage = firstPage(source);
    expect(
      expectDefined(sourcePage.nodes.card, "card").props.bindings,
    ).toHaveLength(1);
    expect(sourcePage.variableModeId).toBe(DARK_MODE_ID);
  });
});
