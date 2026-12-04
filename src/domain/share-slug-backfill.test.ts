import { describe, expect, it } from "vitest";
import { planSlugBackfill } from "./share-slug-backfill";

const day = (value: number) => new Date(Date.UTC(2026, 0, value));

const org = (id: string, name: string, slug: string | null, at: number) => ({
  id,
  name,
  slug,
  createdAt: day(at),
});

const project = (
  id: string,
  name: string,
  slug: string | null,
  at: number,
  organizationId: string,
) => ({ id, name, slug, createdAt: day(at), organizationId });

const pairs = (
  items: readonly { readonly targetId: string; readonly slug: string }[],
) => items.map((item) => [item.targetId, item.slug]);

describe("planSlugBackfill organizations", () => {
  it("keeps existing slugs and only assigns the missing ones", () => {
    const plan = planSlugBackfill(
      {
        organizations: [
          org("o1", "Drafs", "drafs", 1),
          org("o2", "Acme", null, 2),
        ],
        projects: [],
      },
      [],
    );
    expect(plan.organizations).toEqual([
      { kind: "organization", scope: "", targetId: "o2", slug: "acme" },
    ]);
  });

  it("resolves collisions by age with a numbered suffix", () => {
    const plan = planSlugBackfill(
      {
        organizations: [org("b", "Acme", null, 2), org("a", "Acme", null, 1)],
        projects: [],
      },
      [],
    );
    expect(pairs(plan.organizations)).toEqual([
      ["a", "acme"],
      ["b", "acme-2"],
    ]);
  });

  it("avoids slugs already claimed in the history", () => {
    const plan = planSlugBackfill(
      { organizations: [org("a", "Acme", null, 1)], projects: [] },
      [{ kind: "organization", scope: "", slug: "acme" }],
    );
    expect(plan.organizations[0]?.slug).toBe("acme-2");
  });
});

describe("planSlugBackfill projects", () => {
  it("numbers project slugs per organization and never uses reserved words", () => {
    const plan = planSlugBackfill(
      {
        organizations: [],
        projects: [
          project("p1", "Landing", null, 1, "o1"),
          project("p2", "Landing", null, 2, "o1"),
          project("p3", "Landing", null, 3, "o2"),
          project("p4", "New", null, 4, "o2"),
        ],
      },
      [],
    );
    expect(pairs(plan.projects)).toEqual([
      ["p1", "landing"],
      ["p2", "landing-2"],
      ["p3", "landing"],
      ["p4", "new-design"],
    ]);
  });

  it("is idempotent: nothing pending once every row has a slug", () => {
    const plan = planSlugBackfill(
      {
        organizations: [org("a", "Acme", "acme", 1)],
        projects: [project("p", "X", "landing", 1, "a")],
      },
      [],
    );
    expect(plan).toEqual({ organizations: [], projects: [] });
  });
});
