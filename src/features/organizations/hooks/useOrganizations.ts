import { fetchListOrgs } from "@/features/organizations/services/organizations";
import { queryOptions, useQuery } from "@tanstack/react-query";

export const ORGANIZATIONS_QUERY_KEY = "organizations";

const ORGANIZATIONS_STALE_TIME_MS = 5 * 60 * 1000;

export function organizationsQueryOptions() {
  return queryOptions({
    queryKey: [ORGANIZATIONS_QUERY_KEY],
    queryFn: fetchListOrgs,
    staleTime: ORGANIZATIONS_STALE_TIME_MS,
  });
}

export function useOrganizations() {
  return useQuery(organizationsQueryOptions());
}
