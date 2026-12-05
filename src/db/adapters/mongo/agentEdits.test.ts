import { afterEach, describe, expect, it, vi } from "vitest";
import { createMongoAgentEdits } from "./agentEdits";
import { AgentEdit } from "./schemas/agentEdits";

const mocks = vi.hoisted(() => ({
  updateOne:
    vi.fn<
      (filter: unknown, update: unknown, options: unknown) => Promise<unknown>
    >(),
}));

vi.mock("./schemas/agentEdits", () => ({
  AgentEdit: { updateOne: mocks.updateOne, findOne: vi.fn() },
}));

const PROJECT = "64b000000000000000000001";

const RECORD = {
  projectId: PROJECT,
  rev: 8,
  fromRev: 7,
  tool: "apply_operations",
  pageId: "page",
  changedIds: ["a"],
  undoJson: null,
  createdAt: new Date("2026-12-04T10:00:00.000Z"),
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("createMongoAgentEdits saveLatest", () => {
  it("only replaces an older edit and marks a missing undo", async () => {
    mocks.updateOne.mockResolvedValue({});

    await createMongoAgentEdits(null).saveLatest(RECORD);

    const [filter, update] = mocks.updateOne.mock.calls[0] ?? [];
    expect(JSON.stringify(filter)).toContain('"rev":{"$lt":8}');
    expect(JSON.stringify(update)).toContain('"canUndo":false');
    expect(vi.mocked(AgentEdit.updateOne)).toHaveBeenCalledTimes(1);
  });

  it("retries once without upsert on the duplicate key of a racing record", async () => {
    mocks.updateOne.mockRejectedValueOnce({ code: 11000 });
    mocks.updateOne.mockResolvedValueOnce({});

    await createMongoAgentEdits(null).saveLatest(RECORD);

    expect(mocks.updateOne).toHaveBeenCalledTimes(2);
    expect(mocks.updateOne.mock.calls[1]?.[2]).toMatchObject({ upsert: false });
  });

  it("rethrows any other failure", async () => {
    mocks.updateOne.mockRejectedValue(new Error("down"));

    await expect(
      createMongoAgentEdits(null).saveLatest(RECORD),
    ).rejects.toThrow("down");
  });
});
