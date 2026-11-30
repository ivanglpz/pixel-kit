import { fetchOAuthProviders } from "@/features/account/services/users";
import { useQuery } from "@tanstack/react-query";

export const OAUTH_PROVIDERS_QUERY_KEY = "oauth-providers";

const OAUTH_PROVIDERS_STALE_TIME_MS = Infinity;

export function useOAuthProviders() {
  return useQuery({
    queryKey: [OAUTH_PROVIDERS_QUERY_KEY],
    queryFn: fetchOAuthProviders,
    staleTime: OAUTH_PROVIDERS_STALE_TIME_MS,
  });
}
