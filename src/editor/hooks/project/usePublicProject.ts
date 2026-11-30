import { skipToken, useQuery } from "@tanstack/react-query";
import { fetchPublicProjectIndex } from "@/editor/services/public-projects";
import type { PublicProjectIndex } from "@/domain/public-project";
import { NEVER_STALE_TIME } from "@/editor/constants/cache";

export const PUBLIC_PROJECT_QUERY_KEY = "public_project";

function isSeedFor(
  projectId: string | null,
  initialIndex: PublicProjectIndex | null,
): initialIndex is PublicProjectIndex {
  return initialIndex !== null && initialIndex.id === projectId;
}

export function usePublicProjectIndex(
  projectId: string | null,
  initialIndex: PublicProjectIndex | null,
) {
  return useQuery({
    queryKey: [PUBLIC_PROJECT_QUERY_KEY, projectId],
    queryFn:
      projectId === null
        ? skipToken
        : ({ signal }) => fetchPublicProjectIndex(projectId, signal),
    ...(isSeedFor(projectId, initialIndex)
      ? { initialData: initialIndex }
      : {}),
    staleTime: NEVER_STALE_TIME,
    refetchOnWindowFocus: false,
  });
}
