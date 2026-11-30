import { describe, expect, it } from "vitest";
import type { DocumentState } from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import {
  createEmptyGuestDocument,
  createGuestRecord,
  detachVariables,
  readGuestRecord,
  updateGuestRecord,
} from "@/editor/utils/guestRecord";

const TEMPLATE = { kind: "template" } as const;

function savedRecord() {
  return createGuestRecord({
    name: "Landing",
    source: TEMPLATE,
    doc: createEmptyGuestDocument("page"),
    now: 1,
  });
}

describe("readGuestRecord", () => {
  it("reads a saved record back unchanged", () => {
    const record = savedRecord();
    const read = readGuestRecord(record);

    expect(read).not.toBeNull();
    expect(read?.record).toEqual(record);
    expect(read?.doc.currentPageId).toBe("page");
  });

  it("returns null for an unknown recordVersion, corrupt data or an invalid document", () => {
    const record = savedRecord();

    expect(readGuestRecord({ ...record, recordVersion: 2 })).toBeNull();
    expect(readGuestRecord("{not json")).toBeNull();
    expect(readGuestRecord(null)).toBeNull();
    expect(
      readGuestRecord({ ...record, document: { schemaVersion: 99 } }),
    ).toBeNull();
    expect(
      readGuestRecord({ ...record, source: { kind: "remix" } }),
    ).toBeNull();
  });
});

describe("updateGuestRecord", () => {
  it("keeps importId and source when saving changes", () => {
    const record = savedRecord();
    const updated = updateGuestRecord(
      record,
      createEmptyGuestDocument("next"),
      2,
    );

    expect(updated.importId).toBe(record.importId);
    expect(updated.source).toEqual(record.source);
    expect(updated.updatedAt).toBe(2);
    expect(updated.document.DESIGN_MODE.ID).toBe("next");
  });

  it("only createGuestRecord generates a new importId", () => {
    expect(savedRecord().importId).not.toBe(savedRecord().importId);
  });
});

describe("detachVariables", () => {
  it("removes every binding and the page variable mode, keeping resolved props", () => {
    const empty = createEmptyGuestDocument("page");
    const bound: DocumentState = {
      ...empty,
      pages: empty.pages.map((page) => ({
        ...page,
        variableModeId: "mode",
        rootIds: ["frame"],
        nodes: {
          frame: {
            id: "frame",
            kind: "FRAME",
            parentId: null,
            children: [],
            version: 1,
            props: {
              ...DEFAULT_NODE_PROPS,
              fillColor: "#ff0000",
              bindings: [{ prop: "fillColor", variableId: "brand" }],
            },
          },
        },
      })),
    };

    const detached = detachVariables(bound);
    const [page] = detached.pages;

    expect(page.variableModeId).toBeNull();
    expect(page.nodes.frame.props.bindings).toEqual([]);
    expect(page.nodes.frame.props.fillColor).toBe("#ff0000");
    expect(bound.pages[0].nodes.frame.props.bindings).toHaveLength(1);
  });
});
