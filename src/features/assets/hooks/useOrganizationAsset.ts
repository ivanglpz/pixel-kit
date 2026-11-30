import {
  ASSETS_STALE_TIME_MS,
  getAsset,
} from "@/features/assets/services/assets";
import {
  resolveOrganizationAssetLookup,
  type FetchedAsset,
} from "@/features/assets/utils/asset-list";
import { skipToken, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useProjects } from "@/hooks/useProjects";

export const ASSET_QUERY_KEY = "asset";

const NOT_FOUND_STATUS = 404;

async function fetchAsset(
  assetId: string,
  signal: AbortSignal,
): Promise<FetchedAsset> {
  try {
    return { kind: "found", asset: await getAsset(assetId, signal) };
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === NOT_FOUND_STATUS) {
      return { kind: "not-found" };
    }
    throw error;
  }
}

export function useOrganizationAsset(
  organizationId: string,
  assetId: string | null,
) {
  const projects = useProjects(assetId === null ? null : organizationId);
  const asset = useQuery({
    queryKey: [ASSET_QUERY_KEY, assetId],
    queryFn:
      assetId === null
        ? skipToken
        : ({ signal }) => fetchAsset(assetId, signal),
    staleTime: ASSETS_STALE_TIME_MS,
  });

  const lookup = resolveOrganizationAssetLookup({
    fetched: asset.data === undefined ? null : asset.data,
    isError: asset.isError || projects.isError,
    projectIds:
      projects.data === undefined
        ? null
        : projects.data.map((project) => project._id),
  });

  const retry = () =>
    Promise.all([
      asset.isError ? asset.refetch() : null,
      projects.isError ? projects.refetch() : null,
    ]);

  return { lookup, retry };
}
