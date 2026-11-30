import { isRecord } from "@/editor/document";
import { isGuestImportId } from "@/domain/guest-import";

export const LEGACY_GUEST_RECORD_KEY = "legacy";

export type LegacyGuestMigration =
  | { readonly kind: "none" }
  | { readonly kind: "move"; readonly key: string; readonly value: unknown };

const NO_MIGRATION: LegacyGuestMigration = { kind: "none" };

export function planLegacyGuestMigration(raw: unknown): LegacyGuestMigration {
  if (raw === undefined || raw === null) return NO_MIGRATION;
  const key =
    isRecord(raw) && isGuestImportId(raw.importId)
      ? raw.importId
      : LEGACY_GUEST_RECORD_KEY;
  return { kind: "move", key, value: raw };
}
