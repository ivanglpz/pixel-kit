import { ASSET_FACETS_QUERY_KEY, listAssetFacets } from "@/services/assets";
import { skipToken, useQuery } from "@tanstack/react-query";

const ASSET_FACETS_STALE_TIME_MS = 60 * 1000;

export function useOrganizationAssetFacets(organizationId: string | null) {
  return useQuery({
    queryKey: [
      ASSET_FACETS_QUERY_KEY,
      { kind: "organization", organizationId },
    ],
    queryFn:
      organizationId === null
        ? skipToken
        : ({ signal }) =>
            listAssetFacets(
              { kind: "organization", organizationId, projectId: null },
              signal,
            ),
    staleTime: ASSET_FACETS_STALE_TIME_MS,
  });
}
