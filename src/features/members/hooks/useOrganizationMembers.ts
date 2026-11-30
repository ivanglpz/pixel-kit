import { fetchOrganizationMembers } from "@/features/members/services/organization-members";
import { skipToken, useQuery } from "@tanstack/react-query";

export const ORGANIZATION_MEMBERS_QUERY_KEY = "organization-members";

const ORGANIZATION_MEMBERS_STALE_TIME_MS = 30 * 1000;

export function useOrganizationMembers(organizationId: string | null) {
  return useQuery({
    queryKey: [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
    queryFn:
      organizationId === null
        ? skipToken
        : ({ signal }) => fetchOrganizationMembers(organizationId, signal),
    staleTime: ORGANIZATION_MEMBERS_STALE_TIME_MS,
  });
}
