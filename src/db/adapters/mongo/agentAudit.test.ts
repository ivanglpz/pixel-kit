import { afterEach, describe, expect, it, vi } from "vitest";
import { createMongoAgentAudit } from "./agentAudit";
import { AgentAudit } from "./schemas/agentAudit";

const mocks = vi.hoisted(() => ({
  find: vi.fn<(filter: unknown) => unknown>(),
}));

vi.mock("./schemas/agentAudit", () => ({
  AgentAudit: { create: vi.fn(async () => []), find: mocks.find },
}));

const USER = "64b000000000000000000001";
const TOKEN = "64b000000000000000000004";
const ORG = "64b000000000000000000002";
const CREATED = new Date("2026-12-01T10:00:00.000Z");

const STORED_ROW = {
  _id: { toString: () => "id-1" },
  userId: { toString: () => USER },
  tokenId: { toString: () => TOKEN },
  organizationId: null,
  projectId: { toString: () => "p1" },
  tool: "get_project",
  access: "read",
  outcome: "ok",
  errorCode: null,
  durationMs: 5,
  createdAt: CREATED,
};

function chainReturning(rows: readonly unknown[]) {
  const limit = vi.fn(() => ({ lean: async () => rows }));
  const sort = vi.fn(() => ({ limit }));
  const session = vi.fn(() => ({ sort }));
  mocks.find.mockReturnValue({ session });
  return { sort, limit };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("createMongoAgentAudit insert", () => {
  it("stores ids as object ids and keeps nulls", async () => {
    await createMongoAgentAudit(null).insert({
      userId: USER,
      tokenId: TOKEN,
      organizationId: ORG,
      projectId: null,
      tool: "get_project",
      access: "read",
      outcome: "ok",
      errorCode: null,
      durationMs: 5,
      createdAt: CREATED,
    });

    const [documents] = vi.mocked(AgentAudit.create).mock.calls[0] ?? [];
    const [stored] = Array.isArray(documents) ? documents : [];
    expect(String(stored?.userId)).toBe(USER);
    expect(String(stored?.organizationId)).toBe(ORG);
    expect(stored?.projectId).toBeNull();
    expect(stored?.tool).toBe("get_project");
  });
});

describe("createMongoAgentAudit listByUser", () => {
  it("returns newest first with string ids", async () => {
    const { sort, limit } = chainReturning([STORED_ROW]);

    const records = await createMongoAgentAudit(null).listByUser({
      userId: USER,
      limit: 26,
      beforeId: null,
    });

    expect(sort).toHaveBeenCalledWith({ _id: -1 });
    expect(limit).toHaveBeenCalledWith(26);
    expect(records).toEqual([
      expect.objectContaining({
        id: "id-1",
        userId: USER,
        organizationId: null,
        projectId: "p1",
      }),
    ]);
  });

  it("filters by the cursor when there is one", async () => {
    chainReturning([]);

    await createMongoAgentAudit(null).listByUser({
      userId: USER,
      limit: 26,
      beforeId: TOKEN,
    });

    const [filter] = mocks.find.mock.calls[0] ?? [];
    expect(JSON.stringify(filter)).toContain('"$lt"');
  });
});
