import type {
  AppliedMigration,
  MigrationStore,
} from "@/db/ports/migration-store";
import { isDuplicateKeyError } from "./duplicateKey";
import { Migration, MIGRATION_LOCK_ID } from "./schemas/migrations";

async function listApplied(): Promise<readonly AppliedMigration[]> {
  const rows = await Migration.find({ appliedAt: { $exists: true } })
    .sort({ _id: 1 })
    .lean<{ readonly _id: string; readonly appliedAt: Date }[]>();
  return rows.map((row) => ({ name: row._id, appliedAt: row.appliedAt }));
}

async function recordApplied(name: string, appliedAt: Date): Promise<void> {
  await Migration.updateOne(
    { _id: name },
    { $setOnInsert: { appliedAt } },
    { upsert: true },
  );
}

async function acquireLock(
  owner: string,
  now: Date,
  ttlMs: number,
): Promise<boolean> {
  try {
    await Migration.updateOne(
      {
        _id: MIGRATION_LOCK_ID,
        $or: [{ expiresAt: { $lte: now } }, { owner }],
      },
      { $set: { owner, expiresAt: new Date(now.getTime() + ttlMs) } },
      { upsert: true },
    );
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error)) return false;
    throw error;
  }
}

async function releaseLock(owner: string): Promise<void> {
  await Migration.deleteOne({ _id: MIGRATION_LOCK_ID, owner });
}

export const MONGO_MIGRATION_STORE: MigrationStore = {
  listApplied,
  recordApplied,
  acquireLock,
  releaseLock,
};
