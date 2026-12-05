import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_NODE_PROPS } from "@/editor/agent";
import { editorSessions } from "@/editor/bridge/registry";
import { createDocumentState } from "@/editor/document";
import { fetchAgentEdit } from "@/editor/services/project-document";
import { AgentEditUndoError, undoAgentEdit } from "./agent-edit-undo";

vi.mock("@/editor/services/project-document", () => ({
  fetchAgentEdit: vi.fn(),
}));

const SUMMARY = {
  rev: 5,
  fromRev: 4,
  tool: "apply_operations",
  pageId: "page",
  changedIds: ["hero"],
  createdAt: "2026-12-04T10:00:00.000Z",
  canUndo: true,
};
const UNDO = {
  pageId: "page",
  rootIdsBefore: ["card"],
  nodes: [{ id: "hero", row: null }],
};

function frame(id: string) {
  return {
    id,
    kind: "FRAME" as const,
    parentId: null,
    props: DEFAULT_NODE_PROPS,
    children: [],
  };
}

function openProject() {
  const doc = createDocumentState({
    schemaVersion: 1,
    currentPageId: "page",
    pages: [
      {
        id: "page",
        name: "page",
        color: "#242424",
        isVisible: true,
        viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
        variableModeId: null,
        role: "canvas",
        roots: [frame("card"), frame("hero")],
      },
    ],
  });
  const opened = editorSessions.open("p1", doc);
  if (opened.kind === "restore-failed") {
    throw new Error("the session was not created");
  }
  return opened.core;
}

function undoWith(core: ReturnType<typeof openProject>, localRev: number) {
  return undoAgentEdit({
    core,
    projectId: "p1",
    summary: SUMMARY,
    readLocalRev: () => localRev,
  });
}

function serverHas(remote: object) {
  vi.mocked(fetchAgentEdit).mockResolvedValue(remote as never);
}

async function reasonOf(promise: Promise<void>) {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  return error instanceof AgentEditUndoError ? error.reason : null;
}

afterEach(() => {
  vi.clearAllMocks();
  editorSessions.clear();
});

describe("undoAgentEdit", () => {
  it("reverts the call as one history step and clears the marks", async () => {
    const core = openProject();
    core.markAgentChanges(["hero"]);
    serverHas({ summary: SUMMARY, undo: UNDO });

    await undoWith(core, 5);

    const page = core.getSnapshot().doc.pages[0];
    expect(page?.rootIds).toEqual(["card"]);
    expect(page?.nodes.hero).toBeUndefined();
    expect(core.getSnapshot().agentMarks).toEqual([]);
    expect(core.hasUnsavedChanges()).toBe(true);
  });

  it("refuses to run over unsaved changes without calling the server", async () => {
    const core = openProject();
    serverHas({ summary: SUMMARY, undo: UNDO });
    await undoWith(core, 5);
    vi.mocked(fetchAgentEdit).mockClear();

    expect(await reasonOf(undoWith(core, 5))).toBe("unsaved");
    expect(fetchAgentEdit).not.toHaveBeenCalled();
  });
});

describe("undoAgentEdit refusals", () => {
  it("refuses when the local rev is not the one of the call", async () => {
    const core = openProject();
    serverHas({ summary: SUMMARY, undo: UNDO });

    expect(await reasonOf(undoWith(core, 6))).toBe("stale");
    expect(core.getSnapshot().doc.pages[0]?.nodes.hero).toBeDefined();
  });

  it("refuses when the server moved to another edit", async () => {
    const core = openProject();
    serverHas({ summary: { ...SUMMARY, rev: 6 }, undo: UNDO });

    expect(await reasonOf(undoWith(core, 5))).toBe("stale");
  });

  it("refuses when the server has no undo", async () => {
    const core = openProject();
    serverHas({ summary: SUMMARY, undo: null });

    expect(await reasonOf(undoWith(core, 5))).toBe("unavailable");
  });
});
