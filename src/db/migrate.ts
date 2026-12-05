import { randomUUID } from "node:crypto";
import { getDatabase, getMigrationStore } from "./ports/database";
import { MIGRATIONS } from "./migrations/registry";
import { runMigrations, type MigrationRun } from "./migrations/runner";

const LOCK_TTL_MS = 10 * 60 * 1000;

export async function migrateDatabase(): Promise<MigrationRun> {
  const [db, store] = await Promise.all([getDatabase(), getMigrationStore()]);
  return runMigrations({
    store,
    migrations: MIGRATIONS,
    context: { db },
    owner: randomUUID(),
    now: () => new Date(),
    lockTtlMs: LOCK_TTL_MS,
  });
}
