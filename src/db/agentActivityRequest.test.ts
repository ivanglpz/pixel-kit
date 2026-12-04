import { afterEach, describe, expect, it, vi } from "vitest";
import { agentActivityReply } from "./agentActivityRequest";
import { listAgentActivity } from "./agentAudit";

vi.mock("./agentAudit", () => ({
  isActivityCursor: (value: unknown) => value === "64b000000000000000000001",
  listAgentActivity: vi.fn(async () => ({ entries: [], nextCursor: null })),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("agentActivityReply", () => {
  it("only answers GET", async () => {
    expect((await agentActivityReply("POST", undefined, "u1")).status).toBe(
      405,
    );
  });

  it("rejects a cursor that is not an id", async () => {
    expect((await agentActivityReply("GET", "x", "u1")).status).toBe(400);
  });

  it("lists the activity of the signed in user with tool titles", async () => {
    const reply = await agentActivityReply("GET", undefined, "u1");

    expect(reply).toEqual({
      status: 200,
      body: { data: { entries: [], nextCursor: null } },
    });
    const [userId, cursor, titleOf] =
      vi.mocked(listAgentActivity).mock.calls[0] ?? [];
    expect([userId, cursor, titleOf?.("get_project")]).toEqual([
      "u1",
      null,
      "Get project",
    ]);
  });

  it("answers 500 when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(listAgentActivity).mockRejectedValueOnce(new Error("down"));

    expect((await agentActivityReply("GET", undefined, "u1")).status).toBe(500);
  });
});
