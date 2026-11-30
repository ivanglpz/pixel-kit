import type { OrganizationSummary } from "./organizations";

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function findOrganization(
  organizations: readonly OrganizationSummary[],
  organizationId: string | null,
): OrganizationSummary | null {
  return (
    organizations.find((organization) => organization._id === organizationId) ??
    null
  );
}

export function hasProjectPreview(previewUrl: string): boolean {
  return previewUrl !== "" && previewUrl !== "./default_bg.png";
}
