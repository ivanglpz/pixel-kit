import { describe, expect, it, vi } from "vitest";
import type { NextApiResponse } from "next";
import { agentEditRoute } from "./agentEditRoute";
import { agentEditReply } from "./agentEditRequest";

vi.mock("./middleware/route", () => ({
  authedRoute: (config: unknown) => config,
}));
vi.mock("./agentEditRequest", () => ({
  agentEditReply: vi.fn(async () => ({
    status: 200,
    body: { data: { summary: null, undo: null } },
  })),
}));

interface RouteConfig {
  readonly method: string;
  readonly handle: (
    req: Readonly<{
      userId: string;
      query: Readonly<Record<string, string>>;
    }>,
    res: NextApiResponse,
  ) => Promise<unknown>;
}

describe("GET /projects/:id/agent-edit", () => {
  it("answers with the reply, never cached, and asks for the undo on ?undo=1", async () => {
    const config = agentEditRoute as unknown as RouteConfig;
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const setHeader = vi.fn();

    await config.handle({ userId: "u1", query: { id: "p1", undo: "1" } }, {
      status,
      setHeader,
    } as unknown as NextApiResponse);

    expect(config.method).toBe("GET");
    expect(agentEditReply).toHaveBeenCalledWith({
      userId: "u1",
      projectId: "p1",
      wantsUndo: true,
    });
    expect(setHeader).toHaveBeenCalledWith("Cache-Control", "no-store");
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      data: { summary: null, undo: null },
    });
  });
});
