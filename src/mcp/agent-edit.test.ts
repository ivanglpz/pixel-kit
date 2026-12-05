import { afterEach, describe, expect, it, vi } from "vitest";
import { recordAgentEdit } from "@/db/agentEdits";
import { commitAgentEdit } from "@/db/agentProjects";
import type { AllowedProjectAccess } from "@/db/projectAccess";
import { NO_RESOURCES, runAgentEdit } from "./agent-edit";

vi.mock("@/db/agentEdits", () => ({ recordAgentEdit: vi.fn() }));
vi.mock("@/db/agentProjects", () => ({ commitAgentEdit: vi.fn() }));
vi.mock("@/db/assets", () => ({ findOrganizationAssetImages: vi.fn() }));

const ACCESS = {
  projectId: "p1",
  organizationId: "o1",
  role: "owner",
  canEdit: true,
} as unknown as AllowedProjectAccess;

const INPUT = {
  tool: "apply_operations",
  access: ACCESS,
  pageId: "page",
  operations: [],
  resources: NO_RESOURCES,
  expectedRev: null,
};

const CAPTURE = { pageId: "page", changedIds: ["a"], undo: null };

afterEach(() => vi.clearAllMocks());

describe("runAgentEdit", () => {
  it("records the last edit of the project after a committed call", async () => {
    vi.mocked(commitAgentEdit).mockResolvedValue({
      kind: "committed",
      rev: 5,
      fromRev: 4,
      value: { tmp: "a" },
      changedCount: 1,
      edit: CAPTURE,
    });

    const outcome = await runAgentEdit(INPUT);

    expect(outcome).toEqual({ rev: 5, created: { tmp: "a" }, changedCount: 1 });
    expect(recordAgentEdit).toHaveBeenCalledWith({
      projectId: "p1",
      tool: "apply_operations",
      rev: 5,
      fromRev: 4,
      capture: CAPTURE,
    });
  });

  it("records nothing when the call changed nothing", async () => {
    vi.mocked(commitAgentEdit).mockResolvedValue({
      kind: "committed",
      rev: 4,
      fromRev: 4,
      value: {},
      changedCount: 0,
      edit: null,
    });

    await runAgentEdit(INPUT);

    expect(recordAgentEdit).not.toHaveBeenCalled();
  });

  it("records nothing and fails when the project moved on", async () => {
    vi.mocked(commitAgentEdit).mockResolvedValue({ kind: "conflict", rev: 9 });

    await expect(runAgentEdit(INPUT)).rejects.toThrow("rev 9");
    expect(recordAgentEdit).not.toHaveBeenCalled();
  });
});
