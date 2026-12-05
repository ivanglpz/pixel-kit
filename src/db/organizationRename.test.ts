import { beforeEach, describe, expect, it, vi } from "vitest";
import { renameOrganization } from "./organizationRename";

const USER = "665f1c2b9a1e4b0012345670";
const ORG = "665f1c2b9a1e4b0012345678";

const findMembership = vi.hoisted(() => vi.fn());
const rename = vi.hoisted(() => vi.fn());

vi.mock("./organizationMembers", () => ({ findMembership }));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({ organizations: { rename } })),
}));

function member(role: string) {
  findMembership.mockResolvedValue({
    organizationId: ORG,
    organizationName: "Acme",
    userId: USER,
    role,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  rename.mockImplementation(async (id: string, name: string) => ({
    id,
    name,
  }));
});

describe("renameOrganization", () => {
  it.each(["owner", "admin"])(
    "lets an %s rename and trims the name",
    async (role) => {
      member(role);
      await expect(renameOrganization(USER, ORG, "  Beta  ")).resolves.toEqual({
        kind: "renamed",
        organization: { _id: ORG, name: "Beta", role },
      });
      expect(rename).toHaveBeenCalledWith(ORG, "Beta");
    },
  );

  it.each(["editor", "viewer"])("forbids an %s", async (role) => {
    member(role);
    await expect(renameOrganization(USER, ORG, "Beta")).resolves.toEqual({
      kind: "forbidden",
    });
    expect(rename).not.toHaveBeenCalled();
  });
});

describe("renameOrganization rejections", () => {
  it("forbids a non-member", async () => {
    findMembership.mockResolvedValue(null);
    await expect(renameOrganization(USER, ORG, "Beta")).resolves.toEqual({
      kind: "forbidden",
    });
  });

  it("rejects an empty or too long name without writing", async () => {
    member("owner");
    await expect(renameOrganization(USER, ORG, "   ")).resolves.toEqual({
      kind: "invalid",
      reason: "empty",
    });
    await expect(
      renameOrganization(USER, ORG, "a".repeat(61)),
    ).resolves.toEqual({ kind: "invalid", reason: "too-long" });
    expect(rename).not.toHaveBeenCalled();
  });

  it("reports a vanished organization", async () => {
    member("owner");
    rename.mockResolvedValue(null);
    await expect(renameOrganization(USER, ORG, "Beta")).resolves.toEqual({
      kind: "not-found",
    });
  });
});
