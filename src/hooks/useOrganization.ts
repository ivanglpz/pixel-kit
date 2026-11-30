import { fetchListOrgs } from "@/services/organizations";
import { skipToken, useQuery } from "@tanstack/react-query";
import {
  ORGANIZATIONS_QUERY_KEY,
  ORGANIZATIONS_STALE_TIME_MS,
} from "./useOrganizations";

export function useOrganization(organizationId: string | null) {
  return useQuery({
    queryKey: [ORGANIZATIONS_QUERY_KEY],
    queryFn: organizationId === null ? skipToken : fetchListOrgs,
    staleTime: ORGANIZATIONS_STALE_TIME_MS,
    select: (organizations) =>
      organizations.find(
        (organization) => organization._id === organizationId,
      ) ?? null,
  });
}
