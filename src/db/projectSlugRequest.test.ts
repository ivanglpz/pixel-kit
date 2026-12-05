import { beforeEach, describe, expect, it, vi } from "vitest";
import { findProjectOrganizationId } from "./projectAccess";
import { canManageProjectsIn } from "./projectManagerAccess";
import { updateProjectSlug } from "./projectSlugRequest";

const setSlug = vi.hoisted(() => vi.fn());

vi.mock("./projectAccess", () => ({ findProjectOrganizationId: vi.fn() }));
vi.mock("./projectManagerAccess", () => ({ canManageProjectsIn: vi.fn() }));
vi.mock("./shareLinks", () => ({
  readOrganizationSlug: vi.fn(async () => "acme"),
}));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    transaction: async (
      run: (tx: Readonly<Record<string, unknown>>) => Promise<unknown>,
    ) => run({ projects: { setSlug } }),
  })),
}));

const PROJECT_ID = "665f1c2b9a1e4b0012345678";

function resetCollaborators() {
  vi.mocked(findProjectOrganizationId).mockResolvedValue("org-1");
  vi.mocked(canManageProjectsIn).mockResolvedValue(true);
  setSlug.mockReset();
}

describe("updateProjectSlug rejections", () => {
  beforeEach(resetCollaborators);

  it("rejects an invalid id and an invalid slug with the reason", async () => {
    expect(
      (await updateProjectSlug("u", { _id: "x", slug: "ok-slug" })).status,
    ).toBe(400);
    const reply = await updateProjectSlug("u", {
      _id: PROJECT_ID,
      slug: "settings",
    });
    expect(reply).toEqual({
      status: 400,
      body: { error: "Invalid project address", reason: "reserved" },
    });
  });

  it("refuses people who cannot manage projects", async () => {
    vi.mocked(canManageProjectsIn).mockResolvedValue(false);
    expect(
      (await updateProjectSlug("u", { _id: PROJECT_ID, slug: "landing" }))
        .status,
    ).toBe(403);
  });
});

describe("updateProjectSlug writes", () => {
  beforeEach(resetCollaborators);

  it("answers 409 when another project uses the address", async () => {
    setSlug.mockResolvedValue({ kind: "slug-taken" });
    const reply = await updateProjectSlug("u", {
      _id: PROJECT_ID,
      slug: "landing",
    });
    expect(reply.status).toBe(409);
    expect(reply.body).toMatchObject({ reason: "slug-taken" });
  });

  it("saves the normalized slug and returns the organization slug", async () => {
    setSlug.mockResolvedValue({ kind: "updated", project: { id: PROJECT_ID } });
    const reply = await updateProjectSlug("u", {
      _id: PROJECT_ID,
      slug: " Landing ",
    });
    expect(setSlug).toHaveBeenCalledWith(PROJECT_ID, "landing");
    expect(reply.body).toMatchObject({
      data: { _id: PROJECT_ID, slug: "landing", organizationSlug: "acme" },
    });
  });
});
