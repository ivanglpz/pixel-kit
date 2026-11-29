import {
  ASSETS_QUERY_KEY,
  ASSETS_STALE_TIME_MS,
  listAllProjectAssets,
} from "@/services/assets";
import type { AssetSummary } from "@/utils/assets";
import { skipToken, useQuery } from "@tanstack/react-query";

export type ProjectPhoto = AssetSummary;

export function usePhotos(projectId: string | null) {
  return useQuery({
    queryKey: [ASSETS_QUERY_KEY, "project-all", projectId],
    queryFn:
      projectId === null
        ? skipToken
        : ({ signal }) => listAllProjectAssets(projectId, signal),
    staleTime: ASSETS_STALE_TIME_MS,
  });
}
