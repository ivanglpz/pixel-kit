import { skipToken, useQuery, type QueryClient } from "@tanstack/react-query";
import {
  AGENT_EDIT_RETRY_COUNT,
  NEVER_STALE_TIME,
} from "@/editor/constants/cache";
import { fetchAgentEdit } from "@/editor/services/project-document";

export const AGENT_EDIT_QUERY_KEY = "agent_edit";

export function refreshAgentEdit(
  queryClient: Pick<QueryClient, "invalidateQueries">,
  projectId: string,
) {
  return queryClient.invalidateQueries({
    queryKey: [AGENT_EDIT_QUERY_KEY, projectId],
  });
}

export function useAgentEdit(projectId: string | null) {
  return useQuery({
    queryKey: [AGENT_EDIT_QUERY_KEY, projectId],
    queryFn:
      projectId === null
        ? skipToken
        : ({ signal }) => fetchAgentEdit(projectId, false, signal),
    staleTime: NEVER_STALE_TIME,
    retry: AGENT_EDIT_RETRY_COUNT,
  });
}
