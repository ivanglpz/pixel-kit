import { fetchAccessTokens } from "@/features/account/services/access-tokens";
import { useQuery } from "@tanstack/react-query";

export const ACCESS_TOKENS_QUERY_KEY = "access-tokens";

const ACCESS_TOKENS_STALE_TIME_MS = 30 * 1000;

export function useAccessTokens() {
  return useQuery({
    queryKey: [ACCESS_TOKENS_QUERY_KEY],
    queryFn: ({ signal }) => fetchAccessTokens(signal),
    staleTime: ACCESS_TOKENS_STALE_TIME_MS,
  });
}
