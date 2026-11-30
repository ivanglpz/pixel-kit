import { fetchListOrgs } from "@/features/organizations/services/organizations";
import { skipToken, useQuery } from "@tanstack/react-query";
import { organizationsQueryOptions } from "./useOrganizations";

export function useOrganization(organizationId: string | null) {
  return useQuery({
    ...organizationsQueryOptions(),
    queryFn: organizationId === null ? skipToken : fetchListOrgs,
    select: (organizations) =>
      organizations.find(
        (organization) => organization._id === organizationId,
      ) ?? null,
  });
}
