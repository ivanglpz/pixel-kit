import { describe, expect, it } from "vitest";
import type { Database } from "@/db/ports/repositories";
import { migration } from "./202612041200-backfill-share-slugs";

interface Row {
  readonly id: string;
  readonly name: string;
  readonly slug: string | null;
  readonly organizationId?: string;
}

function createDb(organizations: readonly Row[], projects: readonly Row[]) {
  const orgs = new Map(organizations.map((row) => [row.id, row]));
  const rows = new Map(projects.map((row) => [row.id, row]));
  const ensure =
    (store: Map<string, Row>) => async (id: string, base: string) => {
      const current = store.get(id);
      if (current === undefined) return null;
      const taken = new Set([...store.values()].map((row) => row.slug));
      const slug = [base, `${base}-2`, `${base}-3`].find(
        (item) => !taken.has(item),
      );
      const next = { ...current, slug: current.slug ?? slug ?? base };
      store.set(id, next);
      return next;
    };
  const db = {
    organizations: {
      listWithoutSlug: async () =>
        [...orgs.values()].filter((row) => row.slug === null),
      ensureSlug: ensure(orgs),
    },
    projects: {
      listWithoutSlug: async () =>
        [...rows.values()].filter((row) => row.slug === null),
      ensureSlug: ensure(rows),
    },
  } as unknown as Database;
  return { db, orgs, rows };
}

describe("backfill-share-slugs", () => {
  it("gives every organization and project without a slug one", async () => {
    const { db, orgs, rows } = createDb(
      [
        { id: "o1", name: "Acme", slug: null },
        { id: "o2", name: "Done", slug: "done" },
      ],
      [
        { id: "p1", name: "Landing", slug: null, organizationId: "o1" },
        { id: "p2", name: "Landing", slug: null, organizationId: "o1" },
        { id: "p3", name: "Kept", slug: "kept", organizationId: "o2" },
      ],
    );
    await migration.up({ db });
    expect(orgs.get("o1")?.slug).toBe("acme");
    expect(orgs.get("o2")?.slug).toBe("done");
    expect(rows.get("p1")?.slug).toBe("landing");
    expect(rows.get("p2")?.slug).toBe("landing-2");
    expect(rows.get("p3")?.slug).toBe("kept");
  });

  it("is safe to run again", async () => {
    const { db, rows } = createDb(
      [],
      [{ id: "p1", name: "Landing", slug: null, organizationId: "o1" }],
    );
    await migration.up({ db });
    await migration.up({ db });
    expect(rows.get("p1")?.slug).toBe("landing");
  });
});
