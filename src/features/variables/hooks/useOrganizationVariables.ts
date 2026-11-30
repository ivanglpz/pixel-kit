import {
  fetchOrganizationVariables,
  VARIABLES_REFETCH_MS,
  VARIABLES_STALE_TIME_MS,
} from "@/features/variables/services/variables";
import { skipToken, useIsMutating, useQuery } from "@tanstack/react-query";

export const VARIABLES_QUERY_KEY = "variables";

export function useOrganizationVariables(organizationId: string | null) {
  const pendingChanges = useIsMutating({
    mutationKey: [VARIABLES_QUERY_KEY, organizationId],
  });

  return useQuery({
    queryKey: [VARIABLES_QUERY_KEY, organizationId],
    queryFn:
      organizationId === null
        ? skipToken
        : ({ signal }) => fetchOrganizationVariables(organizationId, signal),
    staleTime: VARIABLES_STALE_TIME_MS,
    refetchInterval: pendingChanges > 0 ? false : VARIABLES_REFETCH_MS,
    refetchOnWindowFocus: true,
  });
}
