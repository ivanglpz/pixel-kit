import {
  ASSETS_QUERY_KEY,
  ASSETS_STALE_TIME_MS,
  listAssets,
} from "@/services/assets";
import { ASSET_PAGE_SIZE, type AssetSort } from "@/utils/assets";
import { skipToken, useInfiniteQuery } from "@tanstack/react-query";

export function useProjectAssets(projectId: string | null, sort: AssetSort) {
  return useInfiniteQuery({
    queryKey: [ASSETS_QUERY_KEY, { kind: "project", projectId }, { sort }],
    queryFn:
      projectId === null
        ? skipToken
        : ({ pageParam, signal }) =>
            listAssets(
              {
                scope: { kind: "project", projectId },
                types: [],
                uploadedBy: null,
                usage: "all",
                sort,
                offset: pageParam,
                limit: ASSET_PAGE_SIZE,
              },
              signal,
            ),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    staleTime: ASSETS_STALE_TIME_MS,
  });
}
