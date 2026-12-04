import { fetchConnections } from "@/features/account/services/oauth";
import { useQuery } from "@tanstack/react-query";

export const CONNECTIONS_QUERY_KEY = "mcp-connections";

const CONNECTIONS_STALE_TIME_MS = 30 * 1000;

export function useConnections() {
  return useQuery({
    queryKey: [CONNECTIONS_QUERY_KEY],
    queryFn: ({ signal }) => fetchConnections(signal),
    staleTime: CONNECTIONS_STALE_TIME_MS,
  });
}
