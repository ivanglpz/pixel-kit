import mongoose from "mongoose";
import { migrateDatabase } from "../src/db/migrate";
import { describeMigrationRun } from "../src/db/migrations/runner";

async function main(): Promise<void> {
  const run = await migrateDatabase();
  describeMigrationRun(run).forEach((line) =>
    process.stdout.write(`${line}\n`),
  );
  if (run.kind === "failed") process.exitCode = 1;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
