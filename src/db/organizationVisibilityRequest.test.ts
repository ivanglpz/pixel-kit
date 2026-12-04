import { beforeEach, describe, expect, it, vi } from "vitest";
import { findMembership } from "./organizationMembers";
import {
  findOrganizationVisibility,
  updateOrganizationVisibility,
} from "./organizationVisibility";
import { writeVisibility } from "./organizationVisibilityRequest";

vi.mock("./organizationMembers", () => ({ findMembership: vi.fn() }));
vi.mock("./organizationVisibility", () => ({
  findOrganizationVisibility: vi.fn(),
  updateOrganizationVisibility: vi.fn(),
}));

const BODY = {
  organizationId: "665f1c2b9a1e4b0012345678",
  isPublic: true,
  slug: "acme",
  description: "",
  websiteUrl: "",
};

const OWNER = {
  organizationId: BODY.organizationId,
  organizationName: "Acme",
  userId: "u",
  role: "owner",
} as const;

describe("writeVisibility", () => {
  beforeEach(() => {
    vi.mocked(findMembership).mockResolvedValue(OWNER);
    vi.mocked(findOrganizationVisibility).mockResolvedValue(null);
  });

  it("refuses people who cannot manage the organization", async () => {
    vi.mocked(findMembership).mockResolvedValue(null);
    expect((await writeVisibility("u", BODY)).status).toBe(403);
  });

  it("rejects a reserved slug before touching the database", async () => {
    const reply = await writeVisibility("u", { ...BODY, slug: "api" });
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ reason: "reserved" });
    expect(updateOrganizationVisibility).not.toHaveBeenCalled();
  });

  it("answers 429 with the date when the slug is in cooldown", async () => {
    const availableAt = new Date("2026-12-31T00:00:00.000Z");
    vi.mocked(updateOrganizationVisibility).mockResolvedValue({
      kind: "slug-cooldown",
      availableAt,
    });
    const reply = await writeVisibility("u", BODY);
    expect(reply.status).toBe(429);
    expect(reply.body).toMatchObject({
      reason: "slug-cooldown",
      availableAt: availableAt.toISOString(),
    });
  });

  it("answers 409 when the slug is taken", async () => {
    vi.mocked(updateOrganizationVisibility).mockResolvedValue({
      kind: "slug-taken",
    });
    expect((await writeVisibility("u", BODY)).status).toBe(409);
  });
});
