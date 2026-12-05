import type { MigrationStore } from "@/db/ports/migration-store";

export interface Migration<Context> {
  readonly name: string;
  readonly up: (context: Context) => Promise<void>;
}

export type MigrationRun =
  | { readonly kind: "locked" }
  | { readonly kind: "done"; readonly applied: readonly string[] }
  | {
      readonly kind: "failed";
      readonly applied: readonly string[];
      readonly failed: string;
      readonly error: unknown;
    };

export interface MigrationRunInput<Context> {
  readonly store: MigrationStore;
  readonly migrations: readonly Migration<Context>[];
  readonly context: Context;
  readonly owner: string;
  readonly now: () => Date;
  readonly lockTtlMs: number;
}

const MIGRATION_NAME_PATTERN = /^\d{12}-[a-z0-9]+(-[a-z0-9]+)*$/;

export function isMigrationName(name: string): boolean {
  return MIGRATION_NAME_PATTERN.test(name);
}

export function sortMigrations<Context>(
  migrations: readonly Migration<Context>[],
): readonly Migration<Context>[] {
  const names = migrations.map((migration) => migration.name);
  const invalid = names.find((name) => !isMigrationName(name));
  if (invalid !== undefined) {
    throw new Error(`Migration name "${invalid}" must be YYYYMMDDHHmm-name`);
  }
  const repeated = names.find((name, index) => names.indexOf(name) !== index);
  if (repeated !== undefined) {
    throw new Error(`Migration "${repeated}" is listed twice`);
  }
  return migrations.toSorted((a, b) => a.name.localeCompare(b.name));
}

async function applyInOrder<Context>(
  input: MigrationRunInput<Context>,
  pending: readonly Migration<Context>[],
  applied: readonly string[],
): Promise<MigrationRun> {
  const [next, ...rest] = pending;
  if (next === undefined) return { kind: "done", applied };
  try {
    await next.up(input.context);
    await input.store.recordApplied(next.name, input.now());
  } catch (error) {
    return { kind: "failed", applied, failed: next.name, error };
  }
  return applyInOrder(input, rest, [...applied, next.name]);
}

async function applyPending<Context>(
  input: MigrationRunInput<Context>,
  ordered: readonly Migration<Context>[],
): Promise<MigrationRun> {
  const done = new Set(
    (await input.store.listApplied()).map((entry) => entry.name),
  );
  return applyInOrder(
    input,
    ordered.filter((migration) => !done.has(migration.name)),
    [],
  );
}

export async function runMigrations<Context>(
  input: MigrationRunInput<Context>,
): Promise<MigrationRun> {
  const ordered = sortMigrations(input.migrations);
  const locked = await input.store.acquireLock(
    input.owner,
    input.now(),
    input.lockTtlMs,
  );
  if (!locked) return { kind: "locked" };
  try {
    return await applyPending(input, ordered);
  } finally {
    await input.store.releaseLock(input.owner);
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function describeMigrationRun(run: MigrationRun): readonly string[] {
  switch (run.kind) {
    case "locked":
      return ["migrations: another process is running them, skipped"];
    case "done":
      return run.applied.length === 0
        ? ["migrations: nothing pending"]
        : run.applied.map((name) => `migrations: applied ${name}`);
    case "failed":
      return [
        ...run.applied.map((name) => `migrations: applied ${name}`),
        `migrations: ${run.failed} failed: ${describeError(run.error)}`,
      ];
  }
}
