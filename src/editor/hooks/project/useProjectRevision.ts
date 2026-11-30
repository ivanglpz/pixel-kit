import { fetchProjectRevision } from "@/editor/services/project-document";
import { skipToken, useQuery } from "@tanstack/react-query";
import {
  PROJECT_REVISION_POLL_MS,
  PROJECT_REVISION_RETRY_COUNT,
} from "@/editor/constants/cache";

export const PROJECT_REVISION_QUERY_KEY = "project_revision";

export function useProjectRevision(projectId: string | null) {
  return useQuery({
    queryKey: [PROJECT_REVISION_QUERY_KEY, projectId],
    queryFn:
      projectId === null
        ? skipToken
        : ({ signal }) => fetchProjectRevision(projectId, signal),
    refetchInterval: PROJECT_REVISION_POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: PROJECT_REVISION_RETRY_COUNT,
  });
}
