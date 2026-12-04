import { describe, expect, it, vi } from "vitest";
import { createOrganization, toOrganizationResponse } from "./organizations";

const create = vi.hoisted(() => vi.fn(async () => ({ id: "org-1" })));
const transaction = vi.hoisted(() => vi.fn());

vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    transaction: transaction.mockImplementation(
      async (run: (tx: unknown) => Promise<unknown>) =>
        run({ organizations: { create } }),
    ),
  })),
}));

const RECORD = {
  id: "665f1c2b9a1e4b0012345678",
  name: "Acme",
  members: [{ userId: "u1", role: "owner" }],
  isPublic: true,
  slug: "acme",
  slugChangeCount: 1,
  slugChangedAt: null,
  description: null,
  websiteUrl: null,
} as const;

describe("toOrganizationResponse", () => {
  it("sends the slug and leaves out the fields that are empty", () => {
    expect(toOrganizationResponse(RECORD)).toEqual({
      _id: RECORD.id,
      name: "Acme",
      members: [{ user: "u1", role: "owner" }],
      isPublic: true,
      slug: "acme",
    });
  });

  it("leaves the slug out for organizations that have none yet", () => {
    expect(
      toOrganizationResponse({ ...RECORD, slug: null }),
    ).not.toHaveProperty("slug");
  });
});

describe("createOrganization", () => {
  it("creates the organization and its slug in one transaction", async () => {
    const summary = await createOrganization("user-1", "Acme Studio");
    expect(transaction).toHaveBeenCalledOnce();
    expect(create).toHaveBeenCalledWith({
      name: "Acme Studio",
      slugBase: "acme-studio",
      ownerId: "user-1",
    });
    expect(summary).toEqual({
      _id: "org-1",
      name: "Acme Studio",
      role: "owner",
    });
  });
});
