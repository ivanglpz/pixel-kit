import { fetchProjectRevision } from "@/editor/services/project-document";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PROJECT_REVISION_POLL_MS,
  PROJECT_REVISION_RETRY_COUNT,
} from "@/editor/constants/cache";
import {
  AGENT_EDIT_POLL_FAST_MS,
  isAgentEditActive,
} from "@/domain/agent-edit";
import { AGENT_EDIT_QUERY_KEY } from "./useAgentEdit";
import type { AgentEditResult } from "@/editor/services/project-document";

export const PROJECT_REVISION_QUERY_KEY = "project_revision";

export function revisionPollInterval(
  result: AgentEditResult | undefined,
  now: number,
): number {
  return isAgentEditActive(result?.summary, now)
    ? AGENT_EDIT_POLL_FAST_MS
    : PROJECT_REVISION_POLL_MS;
}

export function useProjectRevision(projectId: string | null) {
  const queryClient = useQueryClient();
  const pollInterval = () =>
    revisionPollInterval(
      queryClient.getQueryData<AgentEditResult>([
        AGENT_EDIT_QUERY_KEY,
        projectId,
      ]),
      Date.now(),
    );

  return useQuery({
    queryKey: [PROJECT_REVISION_QUERY_KEY, projectId],
    queryFn:
      projectId === null
        ? skipToken
        : ({ signal }) => fetchProjectRevision(projectId, signal),
    refetchInterval: pollInterval,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: PROJECT_REVISION_RETRY_COUNT,
  });
}
