import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateOrganizationVisibility } from "./organizationVisibility";

const ORG_ID = "665f1c2b9a1e4b0012345678";

const state = vi.hoisted(() => ({
  read: vi.fn<() => Promise<Record<string, unknown> | null>>(),
  written: vi.fn(),
}));

vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    transaction: async (
      run: (tx: Readonly<Record<string, unknown>>) => Promise<unknown>,
    ) =>
      run({
        organizations: {
          findById: () => state.read(),
          updateVisibility: state.written,
        },
      }),
  })),
}));

const INPUT = {
  isPublic: true,
  slug: "new-name",
  slugChangeAvailableAt: null,
  description: "",
  websiteUrl: "",
};

function organization(overrides: Readonly<Record<string, unknown>>) {
  return {
    id: ORG_ID,
    name: "Acme",
    members: [],
    isPublic: true,
    slug: "old-name",
    slugChangeCount: 0,
    slugChangedAt: null,
    description: null,
    websiteUrl: null,
    ...overrides,
  };
}

function resetWritten() {
  state.written.mockReset();
  state.written.mockResolvedValue({
    kind: "updated",
    organization: organization({ slug: "new-name", slugChangeCount: 1 }),
  });
}

describe("updateOrganizationVisibility", () => {
  beforeEach(resetWritten);

  it("answers not found for an invalid id without touching the database", async () => {
    expect(await updateOrganizationVisibility("nope", INPUT)).toEqual({
      kind: "not-found",
    });
  });

  it("writes the new slug while free changes remain", async () => {
    state.read.mockResolvedValue(organization({ slugChangeCount: 2 }));
    const result = await updateOrganizationVisibility(ORG_ID, INPUT);
    expect(result.kind).toBe("updated");
    expect(state.written).toHaveBeenCalledOnce();
  });
});

describe("updateOrganizationVisibility cooldown", () => {
  beforeEach(resetWritten);

  it("blocks a slug change inside the cooldown and reports when it ends", async () => {
    state.read.mockResolvedValue(
      organization({
        slugChangeCount: 3,
        slugChangedAt: new Date(),
      }),
    );
    const result = await updateOrganizationVisibility(ORG_ID, INPUT);
    expect(result.kind).toBe("slug-cooldown");
    expect(state.written).not.toHaveBeenCalled();
  });

  it("does not apply the cooldown when the slug stays the same", async () => {
    state.read.mockResolvedValue(
      organization({
        slugChangeCount: 5,
        slugChangedAt: new Date(),
      }),
    );
    const result = await updateOrganizationVisibility(ORG_ID, {
      ...INPUT,
      slug: "old-name",
    });
    expect(result.kind).toBe("updated");
  });

  it("answers not found when the organization is gone", async () => {
    state.read.mockResolvedValue(null);
    expect(await updateOrganizationVisibility(ORG_ID, INPUT)).toEqual({
      kind: "not-found",
    });
  });
});
