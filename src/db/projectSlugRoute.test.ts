import { describe, expect, it, vi } from "vitest";
import type { NextApiResponse } from "next";
import { projectSlugRoute as handler } from "./projectSlugRoute";

vi.mock("./middleware/route", () => ({
  authedRoute: (config: unknown) => config,
}));
vi.mock("./projectSlugRequest", () => ({
  updateProjectSlug: vi.fn(async () => ({
    status: 409,
    body: { error: "taken", reason: "slug-taken" },
  })),
}));

interface RouteConfig {
  readonly method: string;
  readonly handle: (
    req: Readonly<{ userId: string; body: object }>,
    res: NextApiResponse,
  ) => Promise<unknown>;
}

describe("PUT /projects/slug", () => {
  it("answers with the status and body of the request handler", async () => {
    const config = handler as unknown as RouteConfig;
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    await config.handle(
      { userId: "u1", body: { _id: "p1", slug: "landing" } },
      { status } as unknown as NextApiResponse,
    );
    expect(config.method).toBe("PUT");
    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({ error: "taken", reason: "slug-taken" });
  });
});
