import { fetchAgentActivity } from "@/features/account/services/agent-activity";
import { useInfiniteQuery } from "@tanstack/react-query";

export const AGENT_ACTIVITY_QUERY_KEY = "agent-activity";

const AGENT_ACTIVITY_STALE_TIME_MS = 30 * 1000;
const FIRST_PAGE: string | null = null;

export function useAgentActivity() {
  return useInfiniteQuery({
    queryKey: [AGENT_ACTIVITY_QUERY_KEY],
    queryFn: ({ pageParam, signal }) => fetchAgentActivity(pageParam, signal),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: AGENT_ACTIVITY_STALE_TIME_MS,
  });
}
