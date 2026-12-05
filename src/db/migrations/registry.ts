import { migration as backfillShareSlugs } from "./202612041200-backfill-share-slugs";
import type { MigrationContext } from "./context";
import type { Migration } from "./runner";

export const MIGRATIONS: readonly Migration<MigrationContext>[] = [
  backfillShareSlugs,
];
