import type { NextApiRequest, NextApiResponse } from "next";
import { describe, expect, it, vi } from "vitest";
import { agentActivityRoute } from "./agentActivityRoute";

vi.mock("./middleware/auth", () => ({ withAuth: (run: unknown) => run }));
vi.mock("./agentActivityRequest", () => ({
  agentActivityReply: vi.fn(async () => ({
    status: 200,
    body: { data: { entries: [], nextCursor: null } },
  })),
}));

describe("agentActivityRoute", () => {
  it("writes the status and body of the reply", async () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const run = agentActivityRoute as unknown as (
      req: NextApiRequest,
      res: NextApiResponse,
    ) => Promise<unknown>;
    const req = { method: "GET", query: {}, userId: "u1" };

    await run(req as never, { status } as never);

    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      data: { entries: [], nextCursor: null },
    });
  });
});
