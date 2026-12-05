import { describe, expect, it, vi } from "vitest";
import type { OrganizationRecord, ProjectRecord } from "./ports/records";
import {
  withOrganizationSlug,
  withProjectSlug,
  withProjectSlugs,
} from "./lazySlugs";

function project(slug: string | null): ProjectRecord {
  return { id: "p1", name: "Kawai Coffee", slug } as ProjectRecord;
}

function organization(slug: string | null): OrganizationRecord {
  return { id: "o1", name: "Drafs Studio", slug } as OrganizationRecord;
}

describe("withProjectSlug", () => {
  it("does not write when the project already has a slug", async () => {
    const ensureSlug = vi.fn();
    const found = project("kawai");
    expect(
      await withProjectSlug({ projects: { ensureSlug } } as never, found),
    ).toBe(found);
    expect(ensureSlug).not.toHaveBeenCalled();
  });

  it("asks for a slug based on the name when the project has none", async () => {
    const ensureSlug = vi.fn(async () => project("kawai-coffee"));
    const result = await withProjectSlug(
      { projects: { ensureSlug } } as never,
      project(null),
    );
    expect(ensureSlug).toHaveBeenCalledWith("p1", "kawai-coffee");
    expect(result.slug).toBe("kawai-coffee");
  });

  it("keeps the project as it was when it vanished meanwhile", async () => {
    const ensureSlug = vi.fn(async () => null);
    const found = project(null);
    expect(
      await withProjectSlug({ projects: { ensureSlug } } as never, found),
    ).toBe(found);
  });
});

describe("withOrganizationSlug", () => {
  it("asks for a slug based on the name when the organization has none", async () => {
    const ensureSlug = vi.fn(async () => organization("drafs-studio"));
    const result = await withOrganizationSlug(
      { organizations: { ensureSlug } } as never,
      organization(null),
    );
    expect(ensureSlug).toHaveBeenCalledWith("o1", "drafs-studio");
    expect(result.slug).toBe("drafs-studio");
  });
});

describe("withProjectSlugs", () => {
  it("fills only the projects without a slug, one after another", async () => {
    const ensureSlug = vi.fn(async (id: string) => ({
      ...project(`slug-${id}`),
      id,
    }));
    const result = await withProjectSlugs(
      { projects: { ensureSlug } } as never,
      [
        { ...project(null), id: "a" },
        { ...project("kept"), id: "b" },
        { ...project(null), id: "c" },
      ],
    );
    expect(result.map((item) => item.slug)).toEqual([
      "slug-a",
      "kept",
      "slug-c",
    ]);
    expect(ensureSlug).toHaveBeenCalledTimes(2);
  });
});
