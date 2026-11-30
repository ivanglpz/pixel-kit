import { describe, expect, it } from "vitest";
import {
  LEGACY_GUEST_RECORD_KEY,
  planLegacyGuestMigration,
} from "@/stores/guestProjectsMigration";

const IMPORT_ID = "3f6c1a52-8d4b-4c1e-9a7f-2b5d6e8f0a13";

describe("planLegacyGuestMigration", () => {
  it("moves the v1 record to the key of its importId without changing it", () => {
    const legacy = {
      recordVersion: 1,
      importId: IMPORT_ID,
      name: "Landing",
      source: { kind: "template" },
      document: { schemaVersion: 2 },
      updatedAt: 1,
    };
    const before = JSON.stringify(legacy);
    const plan = planLegacyGuestMigration(legacy);

    expect(plan).toEqual({ kind: "move", key: IMPORT_ID, value: legacy });
    expect(plan.kind === "move" && plan.value).toBe(legacy);
    expect(JSON.stringify(legacy)).toBe(before);
  });

  it("migrates nothing when there is no record", () => {
    expect(planLegacyGuestMigration(undefined)).toEqual({ kind: "none" });
    expect(planLegacyGuestMigration(null)).toEqual({ kind: "none" });
  });

  it("keeps a record without a valid importId under legacy", () => {
    const broken = { recordVersion: 1, importId: "not-a-uuid" };

    expect(planLegacyGuestMigration(broken)).toEqual({
      kind: "move",
      key: LEGACY_GUEST_RECORD_KEY,
      value: broken,
    });
  });
});
