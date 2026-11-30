import {
  ORGANIZATIONS_QUERY_KEY,
  ORGANIZATIONS_STALE_TIME_MS,
} from "@/hooks/useOrganizations";
import { fetchListOrgs } from "@/services/organizations";
import { hasSessionCookie } from "@/hooks/useSessionState";
import { useQuery } from "@tanstack/react-query";

export function useIsOrganizationMember(
  organizationId: string | null,
): boolean {
  const { data: organizations } = useQuery({
    queryKey: [ORGANIZATIONS_QUERY_KEY],
    queryFn: fetchListOrgs,
    staleTime: ORGANIZATIONS_STALE_TIME_MS,
    enabled: organizationId !== null && hasSessionCookie(),
    retry: false,
  });

  return (
    organizations?.some(
      (organization) => organization._id === organizationId,
    ) ?? false
  );
}
