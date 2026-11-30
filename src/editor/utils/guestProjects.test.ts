import { describe, expect, it } from "vitest";
import {
  applyDocumentToRecord,
  readGuestRecords,
  renameGuestRecord,
  toGuestProjectList,
} from "@/editor/utils/guestProjects";
import {
  createEmptyGuestDocument,
  createGuestRecord,
} from "@/editor/utils/guestRecord";
import { serializeProject } from "@/editor/core/serializer";

const TEMPLATE = { kind: "template" } as const;

function record(name: string, now: number) {
  return createGuestRecord({
    name,
    source: TEMPLATE,
    doc: createEmptyGuestDocument(`page-${name}`),
    now,
  });
}

describe("toGuestProjectList", () => {
  it("skips unreadable records and sorts by the last edit first", () => {
    const older = record("Older", 1);
    const newer = record("Newer", 5);
    const list = toGuestProjectList([
      older,
      { recordVersion: 1, importId: "broken" },
      null,
      newer,
    ]);

    expect(list).toEqual([
      { id: newer.importId, name: "Newer", updatedAt: 5 },
      { id: older.importId, name: "Older", updatedAt: 1 },
    ]);
  });

  it("never exposes the document", () => {
    const [summary] = toGuestProjectList([record("Landing", 1)]);

    expect(summary).not.toHaveProperty("document");
  });
});

describe("readGuestRecords", () => {
  it("leaves out a record whose importId isn't a uuid, like one kept under legacy", () => {
    const valid = record("Valid", 2);
    const legacy = { ...record("Legacy", 3), importId: "not-a-uuid" };

    expect(readGuestRecords([legacy, valid])).toEqual([valid]);
  });
});

describe("renameGuestRecord", () => {
  it("trims the name and keeps the design untouched", () => {
    const original = record("Landing", 3);
    const renamed = renameGuestRecord(original, "  Home page  ");

    expect(renamed.name).toBe("Home page");
    expect(renamed.document).toBe(original.document);
    expect(renamed.importId).toBe(original.importId);
    expect(renamed.updatedAt).toBe(original.updatedAt);
  });

  it("falls back to Untitled for an empty name", () => {
    expect(renameGuestRecord(record("Landing", 1), "   ").name).toBe(
      "Untitled",
    );
  });

  it("cuts the name at 120 characters", () => {
    expect(
      renameGuestRecord(record("Landing", 1), "a".repeat(200)).name,
    ).toHaveLength(120);
  });
});

describe("applyDocumentToRecord", () => {
  it("keeps a name renamed before the save lands", () => {
    const renamed = renameGuestRecord(record("Landing", 1), "Home page");
    const document = serializeProject(createEmptyGuestDocument("next"));
    const saved = applyDocumentToRecord(renamed, document, 9);

    expect(saved.name).toBe("Home page");
    expect(saved.document).toBe(document);
    expect(saved.updatedAt).toBe(9);
  });
});
