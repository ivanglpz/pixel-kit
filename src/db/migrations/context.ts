import type { Database } from "@/db/ports/repositories";

export interface MigrationContext {
  readonly db: Database;
}
