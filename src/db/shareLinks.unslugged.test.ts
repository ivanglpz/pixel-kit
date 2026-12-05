import { beforeEach, describe, expect, it, vi } from "vitest";
import { findLegacyShareLookup } from "./shareLinks";

const ORG = "665f1c2b9a1e4b0012345678";
const PROJECT = "665f1c2b9a1e4b0012345679";

const fake = vi.hoisted(() => ({
  organizations: new Map<string, Record<string, unknown>>(),
  projects: new Map<string, Record<string, unknown>>(),
}));

function ensureIn(rows: Map<string, Record<string, unknown>>) {
  return async (id: string, slugBase: string) => {
    const current = rows.get(id);
    if (current === undefined) return null;
    const next = { ...current, slug: current.slug ?? slugBase };
    rows.set(id, next);
    return next;
  };
}

vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    organizations: {
      findById: async (id: string) => fake.organizations.get(id) ?? null,
      ensureSlug: (id: string, slugBase: string) =>
        ensureIn(fake.organizations)(id, slugBase),
    },
    projects: {
      findById: async (id: string) => fake.projects.get(id) ?? null,
      ensureSlug: (id: string, slugBase: string) =>
        ensureIn(fake.projects)(id, slugBase),
    },
  })),
}));

beforeEach(() => {
  fake.organizations.set(ORG, {
    id: ORG,
    name: "Drafs Studio",
    slug: null,
    isPublic: true,
  });
  fake.projects.set(PROJECT, {
    id: PROJECT,
    name: "Kawai Coffee",
    slug: null,
    organizationId: ORG,
    isPublic: true,
  });
});

describe("legacy share lookup for a project that predates slugs", () => {
  it("gives the project and its organization a slug", async () => {
    expect(await findLegacyShareLookup(PROJECT)).toEqual({
      projectId: PROJECT,
      isPublic: true,
      organizationSlug: "drafs-studio",
      projectSlug: "kawai-coffee",
    });
  });

  it("keeps the slug it assigned when the name changes later", async () => {
    const first = await findLegacyShareLookup(PROJECT);
    fake.projects.set(PROJECT, {
      ...fake.projects.get(PROJECT),
      name: "Renamed",
    });
    const second = await findLegacyShareLookup(PROJECT);
    expect(second?.projectSlug).toBe(first?.projectSlug);
  });
});
