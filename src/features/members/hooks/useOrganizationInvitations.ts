import { fetchOrganizationInvitations } from "@/features/members/services/invitations";
import { skipToken, useQuery } from "@tanstack/react-query";

export const ORGANIZATION_INVITATIONS_QUERY_KEY = "organization-invitations";

const ORGANIZATION_INVITATIONS_STALE_TIME_MS = 30 * 1000;

export function useOrganizationInvitations(organizationId: string | null) {
  return useQuery({
    queryKey: [ORGANIZATION_INVITATIONS_QUERY_KEY, organizationId],
    queryFn:
      organizationId === null
        ? skipToken
        : ({ signal }) => fetchOrganizationInvitations(organizationId, signal),
    staleTime: ORGANIZATION_INVITATIONS_STALE_TIME_MS,
  });
}
