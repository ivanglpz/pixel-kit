import {
  ORGANIZATIONS_QUERY_KEY,
  ORGANIZATIONS_STALE_TIME_MS,
} from "@/hooks/useOrganizations";
import { fetchListOrgs } from "@/services/organizations";
import { useQuery } from "@tanstack/react-query";
import Cookies from "js-cookie";

const SESSION_COOKIE = "accessToken";

function hasSession(): boolean {
  return Cookies.get(SESSION_COOKIE) !== undefined;
}

export function useIsOrganizationMember(
  organizationId: string | null,
): boolean {
  const { data: organizations } = useQuery({
    queryKey: [ORGANIZATIONS_QUERY_KEY],
    queryFn: fetchListOrgs,
    staleTime: ORGANIZATIONS_STALE_TIME_MS,
    enabled: organizationId !== null && hasSession(),
    retry: false,
  });

  return (
    organizations?.some(
      (organization) => organization._id === organizationId,
    ) ?? false
  );
}
