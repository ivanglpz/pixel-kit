import { describe, expect, it, vi } from "vitest";
import { projectListRoute as handler } from "./projectListRoute";

vi.mock("./middleware/route", () => ({
  authedRoute: (config: unknown) => config,
}));
vi.mock("./organizationMembers", () => ({
  findMembership: vi.fn(async (_userId: string, id: string) =>
    id === "o1" ? { organizationId: id } : null,
  ),
}));
vi.mock("./projectList", () => ({
  listOrganizationProjects: vi.fn(async () => [{ slug: "landing" }]),
}));

type Handle = (
  req: Readonly<{ userId: string; query: object }>,
  res: Readonly<{ status: (code: number) => { json: (body: object) => void } }>,
) => Promise<unknown>;

async function statusFor(organizationId: string | undefined) {
  const status = vi.fn(() => ({ json: vi.fn() }));
  const { handle } = handler as unknown as { handle: Handle };
  await handle({ userId: "u1", query: { organizationId } }, { status });
  return status;
}

describe("GET /projects/byList", () => {
  it("lists the projects with their slugs for a member", async () => {
    expect(await statusFor("o1")).toHaveBeenCalledWith(200);
  });

  it("rejects a missing organization and non members", async () => {
    expect(await statusFor(undefined)).toHaveBeenCalledWith(400);
    expect(await statusFor("o2")).toHaveBeenCalledWith(403);
  });
});
