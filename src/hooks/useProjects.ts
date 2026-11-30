import { fetchListProjects } from "@/services/projects";
import { skipToken, useQuery } from "@tanstack/react-query";

export const PROJECTS_ORGS_QUERY_KEY = "projects_orgs";

const PROJECTS_STALE_TIME_MS = 30 * 1000;

export function useProjects(organizationId: string | null) {
  return useQuery({
    queryKey: [PROJECTS_ORGS_QUERY_KEY, organizationId],
    queryFn:
      organizationId === null
        ? skipToken
        : () => fetchListProjects(organizationId),
    staleTime: PROJECTS_STALE_TIME_MS,
  });
}
