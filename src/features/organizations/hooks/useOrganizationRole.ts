import type { OrganizationRole } from "@/domain/organization-permissions";
import { useOrganization } from "./useOrganization";

export function useOrganizationRole(
  organizationId: string | null,
): OrganizationRole | null {
  const { data: organization } = useOrganization(organizationId);
  return organization === undefined || organization === null
    ? null
    : organization.role;
}
