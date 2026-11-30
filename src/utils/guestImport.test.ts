import { describe, expect, it } from "vitest";
import {
  GUEST_IMPORT_FALLBACK_NAME,
  GUEST_IMPORT_MAX_NODES,
  orderImportOrganizations,
  parseGuestImportBody,
  resolveCreateRace,
  resolveImportOutcome,
} from "@/utils/guestImport";

const IMPORT_ID = "3f6c1a52-8d4b-4c1e-9a7f-2b5d6e8f0a13";
const ORGANIZATION_ID = "65f1a2b3c4d5e6f7a8b9c0d1";

function frame(id: string) {
  return { id, state: { id, tool: "FRAME", children: [] } };
}

function v2Document(shapes: readonly unknown[]) {
  return {
    schemaVersion: 2,
    DESIGN_MODE: {
      ID: "page",
      LIST: [
        {
          id: "page",
          name: "Page",
          color: "#242424",
          isVisible: true,
          SHAPES: { LIST: shapes },
          VIEWPORT: { SCALE: { x: 1, y: 1 }, POSITION: { x: 0, y: 0 } },
        },
      ],
    },
  };
}

function body(overrides: Readonly<Record<string, unknown>>) {
  return {
    importId: IMPORT_ID,
    organizationId: ORGANIZATION_ID,
    name: "Landing",
    document: v2Document([frame("card")]),
    ...overrides,
  };
}

describe("parseGuestImportBody", () => {
  it("rejects an importId that is not a UUID", () => {
    expect(
      parseGuestImportBody(body({ importId: "abc" }), GUEST_IMPORT_MAX_NODES),
    ).toEqual({ kind: "invalid", reason: "import-id" });
  });

  it("trims long names and replaces empty ones with Untitled", () => {
    const empty = parseGuestImportBody(body({ name: "   " }), 10);
    const long = parseGuestImportBody(body({ name: "a".repeat(200) }), 10);

    expect(empty.kind === "valid" && empty.body.name).toBe(
      GUEST_IMPORT_FALLBACK_NAME,
    );
    expect(long.kind === "valid" && long.body.name.length).toBe(120);
  });

  it("rejects a document that loadProject rejects", () => {
    expect(
      parseGuestImportBody(body({ document: "nope" }), GUEST_IMPORT_MAX_NODES),
    ).toEqual({ kind: "invalid", reason: "document" });
    expect(
      parseGuestImportBody(
        body({ document: { schemaVersion: 99 } }),
        GUEST_IMPORT_MAX_NODES,
      ),
    ).toEqual({ kind: "invalid", reason: "document" });
  });

  it("returns too-large above the node limit", () => {
    const document = v2Document([frame("a"), frame("b"), frame("c")]);

    expect(parseGuestImportBody(body({ document }), 2)).toEqual({
      kind: "too-large",
    });
  });

  it("drops unreadable nodes and reports them instead of rejecting the project", () => {
    const broken = { id: "bad", state: { id: "bad", tool: "NOPE" } };
    const parsed = parseGuestImportBody(
      body({ document: v2Document([frame("card"), broken]) }),
      GUEST_IMPORT_MAX_NODES,
    );

    expect(parsed.kind).toBe("valid");
    if (parsed.kind !== "valid") return;
    expect(parsed.body.doc.pages[0].rootIds).toEqual(["card"]);
    expect(parsed.body.droppedCount).toBe(1);
  });

  it("migrates a valid document from the previous version", () => {
    const parsed = parseGuestImportBody(body({}), GUEST_IMPORT_MAX_NODES);

    expect(parsed.kind).toBe("valid");
    if (parsed.kind !== "valid") return;
    expect(parsed.body.doc.schemaVersion).toBe(3);
    expect(parsed.body.doc.pages[0].rootIds).toEqual(["card"]);
    expect(parsed.body.droppedCount).toBe(0);
  });
});

describe("resolveImportOutcome", () => {
  it("returns existing when the project was already imported, create otherwise", () => {
    expect(resolveImportOutcome("project")).toEqual({
      kind: "existing",
      projectId: "project",
    });
    expect(resolveImportOutcome(null)).toEqual({ kind: "create" });
  });

  it("turns a duplicate key error from a race into existing", () => {
    expect(resolveCreateRace({ code: 11000 }, "project")).toEqual({
      kind: "existing",
      projectId: "project",
    });
    expect(resolveCreateRace(new Error("network"), "project")).toBeNull();
    expect(resolveCreateRace({ code: 11000 }, null)).toBeNull();
  });
});

describe("orderImportOrganizations", () => {
  it("puts the last editable organization first and skips read-only ones", () => {
    const organizations = [
      { _id: "a", name: "A", role: "owner" },
      { _id: "b", name: "B", role: "viewer" },
      { _id: "c", name: "C", role: "admin" },
    ] as const;

    expect(orderImportOrganizations(organizations, "c")).toEqual(["c", "a"]);
    expect(orderImportOrganizations(organizations, "b")).toEqual(["a", "c"]);
  });
});
