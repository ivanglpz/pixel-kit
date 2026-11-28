import { fetchProjectPublicById } from "@/services/projects";
import { skipToken, useQuery } from "@tanstack/react-query";

export const PUBLIC_PROJECT_QUERY_KEY = "public_project";

export function usePublicProject(projectId: string | null) {
  return useQuery({
    queryKey: [PUBLIC_PROJECT_QUERY_KEY, projectId],
    queryFn:
      projectId === null ? skipToken : () => fetchProjectPublicById(projectId),
  });
}
