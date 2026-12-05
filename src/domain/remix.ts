import { canManageProjects } from "./organization-permissions";
import type { OrganizationSummary } from "./organizations";

export type RemixGoal = "edit" | "connect";

export function pickRemixOrganization(
  organizations: readonly OrganizationSummary[],
  lastOrganizationId: string | null,
): OrganizationSummary | null {
  const editable = organizations.filter((organization) =>
    canManageProjects(organization.role),
  );
  const last = editable.find(
    (organization) => organization._id === lastOrganizationId,
  );
  return last ?? editable[0] ?? null;
}
