import { fetchListOrgs } from "@/services/organizations";
import { useQuery } from "@tanstack/react-query";

export const ORGANIZATIONS_QUERY_KEY = "organizations";

export const ORGANIZATIONS_STALE_TIME_MS = 5 * 60 * 1000;

export function useOrganizations() {
  return useQuery({
    queryKey: [ORGANIZATIONS_QUERY_KEY],
    queryFn: fetchListOrgs,
    staleTime: ORGANIZATIONS_STALE_TIME_MS,
  });
}
