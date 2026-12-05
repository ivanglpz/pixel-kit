export type OrganizationSection =
  | "projects"
  | "members"
  | "assets"
  | "settings";

export const ORGANIZATION_SECTIONS: readonly OrganizationSection[] = [
  "projects",
  "members",
  "assets",
  "settings",
];

const SECTION_BY_PATHNAME: Readonly<Record<string, OrganizationSection>> = {
  "/app/[orgId]": "projects",
  "/app/[orgId]/projects/new": "projects",
  "/app/[orgId]/settings/members": "members",
  "/app/[orgId]/assets": "assets",
  "/app/[orgId]/settings/general": "settings",
};

export function resolveOrganizationSection(
  pathname: string,
): OrganizationSection | null {
  return SECTION_BY_PATHNAME[pathname] ?? null;
}
