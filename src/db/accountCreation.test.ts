import { describe, expect, it, vi } from "vitest";
import { createAccount } from "./accountCreation";

const create = vi.hoisted(() => vi.fn(async () => ({ id: "org-1" })));

vi.mock("@/config/env", () => ({ projectTemplateId: () => null }));
vi.mock("@/db/projectCopy", () => ({ copyTemplateProject: vi.fn() }));
vi.mock("@/db/ports/database", () => ({
  getDatabase: vi.fn(async () => {
    const repositories = {
      users: { create: vi.fn(async () => ({ id: "user-1" })) },
      organizations: { create },
    };
    return {
      ...repositories,
      transaction: async (run: (tx: unknown) => Promise<unknown>) =>
        run(repositories),
    };
  }),
}));

describe("createAccount", () => {
  it("gives the first organization a slug base from its name", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await createAccount({
      email: "a@b.c",
      fullName: "Ada",
      photoUrl: null,
      oauthAccount: { provider: "google", providerUserId: "1", email: "a@b.c" },
    });
    expect(create).toHaveBeenCalledWith({
      name: "My Organization",
      slugBase: "my-organization",
      ownerId: "user-1",
    });
  });
});
