import type { NextApiRequest, NextApiResponse } from "next";
import { describe, expect, it, vi } from "vitest";
import { organizationRenameRoute } from "./organizationRenameRoute";

const renameOrganizationReply = vi.hoisted(() =>
  vi.fn(async () => ({ status: 403, body: { error: "Not allowed" } })),
);

vi.mock("./middleware/auth", () => ({ withAuth: (run: unknown) => run }));
vi.mock("./organizationRename", () => ({ renameOrganizationReply }));

type Run = (req: NextApiRequest, res: NextApiResponse) => Promise<unknown>;

describe("organizationRenameRoute", () => {
  it("passes the user and body on and writes the reply", async () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const req = {
      method: "PUT",
      userId: "u1",
      body: { organizationId: "o1", name: "Beta" },
    };

    await (organizationRenameRoute as unknown as Run)(
      req as never,
      { status } as never,
    );

    expect(renameOrganizationReply).toHaveBeenCalledWith("u1", {
      organizationId: "o1",
      name: "Beta",
    });
    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({ error: "Not allowed" });
  });
});
