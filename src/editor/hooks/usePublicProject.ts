import { fetchProjectPublicById } from "@/services/projects";
import { skipToken, useQuery } from "@tanstack/react-query";
import { toProjectDetail, type ProjectDetail } from "./useProject";

export const PUBLIC_PROJECT_QUERY_KEY = "public_project";

async function loadPublicProjectDetail(
  projectId: string,
): Promise<ProjectDetail> {
  return toProjectDetail(await fetchProjectPublicById(projectId));
}

export function usePublicProject(projectId: string | null) {
  return useQuery({
    queryKey: [PUBLIC_PROJECT_QUERY_KEY, projectId],
    queryFn:
      projectId === null ? skipToken : () => loadPublicProjectDetail(projectId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    structuralSharing: false,
  });
}
