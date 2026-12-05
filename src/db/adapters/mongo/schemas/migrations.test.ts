import { describe, expect, it } from "vitest";
import { MIGRATION_LOCK_ID, Migration } from "./migrations";

describe("migrations schema", () => {
  it("uses the migration name as its id and keeps the lock apart", () => {
    expect(Migration.schema.path("_id").instance).toBe("String");
    expect(MIGRATION_LOCK_ID).not.toMatch(/^\d{12}-/);
  });

  it("stores the date of an applied migration and the owner of the lock", () => {
    expect(Migration.schema.path("appliedAt").instance).toBe("Date");
    expect(Migration.schema.path("owner").instance).toBe("String");
    expect(Migration.schema.path("expiresAt").instance).toBe("Date");
  });
});
