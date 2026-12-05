import { afterEach, describe, expect, it, vi } from "vitest";
import {
  readAgentEditSummary,
  readAgentEditUndo,
  recordAgentEdit,
} from "./agentEdits";
import { getDatabase } from "./ports/database";

vi.mock("./ports/database", () => ({ getDatabase: vi.fn() }));

const saveLatest = vi.fn();
const findSummary = vi.fn();
const findUndoJson = vi.fn();

function mockRepository() {
  vi.mocked(getDatabase).mockResolvedValue({
    agentEdits: { saveLatest, findSummary, findUndoJson },
  } as never);
}

const UNDO = { pageId: "page", rootIdsBefore: ["a"], nodes: [] };

const WITH_UNDO = {
  projectId: "p1",
  tool: "apply_operations",
  rev: 5,
  fromRev: 4,
  capture: { pageId: "page", changedIds: ["a"], undo: UNDO },
};

const WITHOUT_UNDO = {
  projectId: "p1",
  tool: "create_page",
  rev: 2,
  fromRev: 1,
  capture: { pageId: null, changedIds: [], undo: null },
};

const STORED = {
  rev: 5,
  fromRev: 4,
  tool: "apply_operations",
  pageId: "page",
  changedIds: ["a"],
  canUndo: true,
  createdAt: new Date("2026-12-04T10:00:00.000Z"),
};

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("recordAgentEdit", () => {
  it("stores the capture with the undo as JSON", async () => {
    mockRepository();

    await recordAgentEdit(WITH_UNDO);

    expect(saveLatest.mock.calls[0]?.[0]).toMatchObject({
      projectId: "p1",
      rev: 5,
      fromRev: 4,
      tool: "apply_operations",
      pageId: "page",
      changedIds: ["a"],
      undoJson: JSON.stringify(UNDO),
    });
  });

  it("stores no undo when the capture has none", async () => {
    mockRepository();

    await recordAgentEdit(WITHOUT_UNDO);

    expect(saveLatest.mock.calls[0]?.[0]).toMatchObject({ undoJson: null });
  });

  it("never throws, a failed record must not fail the agent call", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(getDatabase).mockRejectedValue(new Error("down"));

    await expect(recordAgentEdit(WITHOUT_UNDO)).resolves.toBeUndefined();
  });
});

describe("readAgentEditSummary", () => {
  it("returns null when the project has no edit", async () => {
    mockRepository();
    findSummary.mockResolvedValue(null);

    expect(await readAgentEditSummary("p1")).toBeNull();
  });

  it("serialises the date of the stored edit", async () => {
    mockRepository();
    findSummary.mockResolvedValue(STORED);

    expect(await readAgentEditSummary("p1")).toEqual({
      ...STORED,
      createdAt: "2026-12-04T10:00:00.000Z",
    });
  });
});

describe("readAgentEditUndo", () => {
  it("parses the stored undo", async () => {
    mockRepository();
    findUndoJson.mockResolvedValue(JSON.stringify(UNDO));

    expect(await readAgentEditUndo("p1", 5)).toEqual(UNDO);
    expect(findUndoJson).toHaveBeenCalledWith("p1", 5);
  });

  it("returns null when there is none, or it is corrupt", async () => {
    mockRepository();
    findUndoJson.mockResolvedValueOnce(null);
    findUndoJson.mockResolvedValueOnce("{not json");
    findUndoJson.mockResolvedValueOnce(JSON.stringify({ pageId: 3 }));

    expect(await readAgentEditUndo("p1", 5)).toBeNull();
    expect(await readAgentEditUndo("p1", 5)).toBeNull();
    expect(await readAgentEditUndo("p1", 5)).toBeNull();
  });
});
