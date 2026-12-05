import { withOrganizationSlugs, withProjectSlugs } from "@/db/lazySlugs";
import type { MigrationContext } from "./context";
import type { Migration } from "./runner";

export const migration: Migration<MigrationContext> = {
  name: "202612041200-backfill-share-slugs",
  up: async ({ db }) => {
    await withOrganizationSlugs(db, await db.organizations.listWithoutSlug());
    await withProjectSlugs(db, await db.projects.listWithoutSlug());
  },
};
