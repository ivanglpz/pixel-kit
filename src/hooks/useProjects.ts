import { PROJECTS_ORGS_QUERY_KEY } from "@/editor/hooks/useProject";
import { fetchListProjects } from "@/services/projects";
import { skipToken, useQuery } from "@tanstack/react-query";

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
