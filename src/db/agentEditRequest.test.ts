import { afterEach, describe, expect, it, vi } from "vitest";
import { agentEditReply } from "./agentEditRequest";
import { readAgentEditSummary, readAgentEditUndo } from "./agentEdits";
import { authorizeProject } from "./projectAccess";

vi.mock("./projectAccess", () => ({ authorizeProject: vi.fn() }));
vi.mock("./agentEdits", () => ({
  readAgentEditSummary: vi.fn(),
  readAgentEditUndo: vi.fn(),
}));

const SUMMARY = {
  rev: 5,
  fromRev: 4,
  tool: "apply_operations",
  pageId: "page",
  changedIds: ["a"],
  createdAt: "2026-12-04T10:00:00.000Z",
  canUndo: true,
};
const UNDO = { pageId: "page", rootIdsBefore: [], nodes: [] };

function allow() {
  vi.mocked(authorizeProject).mockResolvedValue({
    kind: "allowed",
    projectId: "p1",
  } as never);
}

function ask(wantsUndo: boolean, projectId: unknown = "p1") {
  return agentEditReply({ userId: "u1", projectId, wantsUndo });
}

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("agentEditReply access", () => {
  it("rejects a missing project id", async () => {
    expect((await ask(false, undefined)).status).toBe(400);
  });

  it("answers 404 when the project is not reachable", async () => {
    vi.mocked(authorizeProject).mockResolvedValue({ kind: "not-found" });

    expect((await ask(false)).status).toBe(404);
  });

  it("answers 403 to a viewer asking for the undo", async () => {
    vi.mocked(authorizeProject).mockResolvedValue({
      kind: "forbidden",
      role: "viewer",
    } as never);

    expect((await ask(true)).status).toBe(403);
  });

  it("asks for edit permission only when the undo is requested", async () => {
    allow();
    vi.mocked(readAgentEditSummary).mockResolvedValue(null);

    await ask(false);
    await ask(true);

    const permissions = vi.mocked(authorizeProject).mock.calls.map((c) => c[2]);
    expect(permissions).toEqual(["view", "edit"]);
  });
});

describe("agentEditReply payload", () => {
  it("returns the summary without the undo payload by default", async () => {
    allow();
    vi.mocked(readAgentEditSummary).mockResolvedValue(SUMMARY);

    expect(await ask(false)).toEqual({
      status: 200,
      body: { data: { summary: SUMMARY, undo: null } },
    });
    expect(readAgentEditUndo).not.toHaveBeenCalled();
  });

  it("returns the undo for the summary rev when requested", async () => {
    allow();
    vi.mocked(readAgentEditSummary).mockResolvedValue(SUMMARY);
    vi.mocked(readAgentEditUndo).mockResolvedValue(UNDO);

    expect((await ask(true)).body).toEqual({
      data: { summary: SUMMARY, undo: UNDO },
    });
    expect(readAgentEditUndo).toHaveBeenCalledWith("p1", 5);
  });

  it("skips the undo when the edit cannot be undone", async () => {
    allow();
    vi.mocked(readAgentEditSummary).mockResolvedValue({
      ...SUMMARY,
      canUndo: false,
    });

    expect((await ask(true)).body).toMatchObject({ data: { undo: null } });
    expect(readAgentEditUndo).not.toHaveBeenCalled();
  });
});

describe("agentEditReply failure", () => {
  it("answers 500 when reading fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(authorizeProject).mockRejectedValue(new Error("down"));

    expect((await ask(false)).status).toBe(500);
  });
});
