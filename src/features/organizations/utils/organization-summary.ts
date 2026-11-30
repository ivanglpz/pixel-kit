import { isRecord } from "@/editor/document";
import { normalizeRole } from "@/domain/organization-permissions";
import type { OrganizationSummary } from "@/domain/organizations";

export function toOrganizationSummary(value: unknown): OrganizationSummary {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.name !== "string"
  ) {
    throw new Error("The organizations response has an unexpected shape");
  }
  return {
    _id: value._id,
    name: value.name,
    role: normalizeRole(value.role),
  };
}
