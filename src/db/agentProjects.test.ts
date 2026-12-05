import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocumentState, type DocumentState } from "@/editor/document";
import { DEFAULT_NODE_PROPS } from "@/editor/agent";
import { commitAgentEdit, type AgentBuild } from "./agentProjects";
import { getDatabase } from "./ports/database";
import type { AllowedProjectAccess } from "./projectAccess";
import { applyProjectChanges, readDocumentState } from "./projectDocument";

vi.mock("./ports/database", () => ({ getDatabase: vi.fn() }));
vi.mock("./projectDocument", () => ({
  applyProjectChanges: vi.fn(),
  readDocumentState: vi.fn(),
}));
vi.mock("./variables", () => ({
  loadVariableIndex: vi.fn(async () => ({ collections: [], variables: {} })),
}));

const EDITOR = {
  projectId: "p1",
  organizationId: "o1",
  role: "owner",
  canEdit: true,
} as unknown as AllowedProjectAccess;
const VIEWER = { ...EDITOR, canEdit: false } as unknown as AllowedProjectAccess;

const CREATE_HERO: AgentBuild<string, never> = {
  kind: "commands",
  value: "ok",
  commands: [
    {
      kind: "createNode",
      pageId: "page",
      parentId: null,
      index: null,
      node: {
        id: "hero",
        kind: "FRAME",
        parentId: null,
        props: DEFAULT_NODE_PROPS,
        children: [],
      },
    },
  ],
};

const NOTHING: AgentBuild<string, never> = {
  kind: "commands",
  value: "noop",
  commands: [],
};

function documentWithCard(): DocumentState {
  return createDocumentState({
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
        roots: [
          {
            id: "card",
            kind: "FRAME",
            parentId: null,
            props: DEFAULT_NODE_PROPS,
            children: [],
          },
        ],
      },
    ],
  });
}

function mockProject(rev: number) {
  vi.mocked(getDatabase).mockResolvedValue({
    projects: {
      findById: vi.fn(async () => ({
        id: "p1",
        name: "Project",
        rev,
        currentPageId: "page",
        storage: "nodes",
      })),
    },
  } as never);
  vi.mocked(readDocumentState).mockResolvedValue({
    kind: "loaded",
    doc: documentWithCard(),
  } as never);
}

afterEach(() => vi.clearAllMocks());

describe("commitAgentEdit access", () => {
  it("does not let a viewer edit", async () => {
    expect(await commitAgentEdit(VIEWER, () => CREATE_HERO, null)).toEqual({
      kind: "forbidden",
    });
  });

  it("answers a conflict when the caller expected another rev", async () => {
    mockProject(3);

    expect(await commitAgentEdit(EDITOR, () => CREATE_HERO, 2)).toEqual({
      kind: "conflict",
      rev: 3,
    });
  });
});

describe("commitAgentEdit capture", () => {
  it("returns what the edit changed with the revs", async () => {
    mockProject(3);
    vi.mocked(applyProjectChanges).mockResolvedValue({
      kind: "applied",
      saved: { rev: 4 } as never,
    });

    const result = await commitAgentEdit(EDITOR, () => CREATE_HERO, null);

    expect(result).toMatchObject({ kind: "committed", rev: 4, fromRev: 3 });
    if (result.kind !== "committed") return;
    expect(result.edit?.pageId).toBe("page");
    expect(result.edit?.changedIds).toEqual(["hero"]);
    expect(result.edit?.undo?.nodes).toEqual([{ id: "hero", row: null }]);
  });

  it("commits and captures nothing when the plan changes nothing", async () => {
    mockProject(3);

    expect(await commitAgentEdit(EDITOR, () => NOTHING, null)).toMatchObject({
      kind: "committed",
      rev: 3,
      fromRev: 3,
      changedCount: 0,
      edit: null,
    });
    expect(applyProjectChanges).not.toHaveBeenCalled();
  });
});
