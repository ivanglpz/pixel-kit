import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDatabase } from "./ports/database";
import {
  findGalleryLookup,
  findLegacyShareLookup,
  findProjectShareLookup,
  readOrganizationSlug,
} from "./shareLinks";

const ORG = "665f1c2b9a1e4b0012345678";
const PROJECT = "665f1c2b9a1e4b0012345679";
const OTHER_ORG = "665f1c2b9a1e4b0012345680";

const fake = vi.hoisted(() => ({
  claims: new Map<string, string>(),
  organizations: new Map<string, Record<string, unknown>>(),
  projects: new Map<string, Record<string, unknown>>(),
}));

vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    slugs: {
      resolve: async (target: {
        readonly kind: string;
        readonly scope: string;
        readonly slug: string;
      }) => {
        const targetId = fake.claims.get(
          `${target.kind}|${target.scope}|${target.slug}`,
        );
        return targetId === undefined ? null : { targetId };
      },
    },
    organizations: {
      findById: async (id: string) => fake.organizations.get(id) ?? null,
      findBySlug: async (slug: string) =>
        [...fake.organizations.values()].find((org) => org.slug === slug) ??
        null,
    },
    projects: {
      findById: async (id: string) => fake.projects.get(id) ?? null,
      findBySlug: async (orgId: string, slug: string) =>
        [...fake.projects.values()].find(
          (project) =>
            project.organizationId === orgId && project.slug === slug,
        ) ?? null,
    },
  })),
}));

function seed() {
  fake.claims.clear();
  fake.organizations.set(ORG, {
    id: ORG,
    slug: "drafs",
    isPublic: true,
  });
  fake.projects.set(PROJECT, {
    id: PROJECT,
    slug: "kawaicoffe",
    organizationId: ORG,
    isPublic: true,
  });
}

describe("project share lookups", () => {
  beforeEach(seed);

  it("finds a project by the current slugs", async () => {
    expect(await findProjectShareLookup("drafs", "kawaicoffe")).toEqual({
      projectId: PROJECT,
      isPublic: true,
      organizationSlug: "drafs",
      projectSlug: "kawaicoffe",
    });
  });

  it("finds a project through old organization and project slugs", async () => {
    fake.claims.set("organization||old-org", ORG);
    fake.claims.set(`project|${ORG}|old-name`, PROJECT);
    expect(await findProjectShareLookup("old-org", "old-name")).toMatchObject({
      organizationSlug: "drafs",
      projectSlug: "kawaicoffe",
    });
  });

  it("finds a project requested by its id under its own organization", async () => {
    expect(await findProjectShareLookup("drafs", PROJECT)).toMatchObject({
      projectId: PROJECT,
      projectSlug: "kawaicoffe",
    });
  });

  it("does not resolve an id that belongs to another organization", async () => {
    fake.organizations.set(OTHER_ORG, {
      id: OTHER_ORG,
      slug: "other",
      isPublic: true,
    });
    expect(await findProjectShareLookup("other", PROJECT)).toBeNull();
  });

  it("does not find a project under another organization", async () => {
    expect(await findProjectShareLookup("drafs", "missing")).toBeNull();
    expect(await findProjectShareLookup("nobody", "kawaicoffe")).toBeNull();
  });
});

describe("legacy and gallery lookups", () => {
  beforeEach(seed);

  it("finds a legacy id and ignores ids that are not valid", async () => {
    expect(await findLegacyShareLookup(PROJECT)).toMatchObject({
      projectId: PROJECT,
      projectSlug: "kawaicoffe",
    });
    expect(await findLegacyShareLookup("not-an-id")).toBeNull();
  });

  it("finds the gallery through an old organization slug", async () => {
    fake.claims.set("organization||old-org", ORG);
    expect(await findGalleryLookup("old-org")).toEqual({
      isPublic: true,
      slug: "drafs",
    });
    expect(await findGalleryLookup("missing")).toBeNull();
  });

  it("reads the organization slug through the database", async () => {
    const db = await getDatabase();
    expect(await readOrganizationSlug(db, ORG)).toBe("drafs");
    expect(await readOrganizationSlug(db, PROJECT)).toBeNull();
  });
});
