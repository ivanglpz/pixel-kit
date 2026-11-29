import type { OrganizationRole } from "@/utils/organizationPermissions";
import { useOrganizations } from "./useOrganizations";

export function useOrganizationRole(
  organizationId: string | null,
): OrganizationRole | null {
  const { data: organizations } = useOrganizations();
  const organization = organizations?.find(
    (candidate) => candidate._id === organizationId,
  );
  return organization === undefined ? null : organization.role;
}
