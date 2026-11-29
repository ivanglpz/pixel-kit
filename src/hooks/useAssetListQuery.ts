import {
  parseAssetListUrl,
  readAssetIdParam,
  type AssetListFilters,
} from "@/utils/assetList";
import { buildOrganizationAssetsHref } from "@/utils/organizationRoutes";
import { useRouter } from "next/router";
import { useState } from "react";

const SHALLOW_REPLACE = { shallow: true, scroll: false } as const;

export function useAssetListQuery(organizationId: string | null) {
  const router = useRouter();

  const [typedQuery, setTypedQuery] = useState<string | null>(null);

  const urlFilters = parseAssetListUrl(router.query);
  const filters: AssetListFilters =
    typedQuery === null ? urlFilters : { ...urlFilters, q: typedQuery };
  const assetId = readAssetIdParam(router.query.asset);

  const replaceUrl = async (
    nextFilters: AssetListFilters,
    nextAssetId: string | null,
  ) => {
    if (organizationId === null) return false;
    return router.replace(
      buildOrganizationAssetsHref(organizationId, nextFilters, nextAssetId),
      undefined,
      SHALLOW_REPLACE,
    );
  };

  const setQuery = (q: string) => {
    setTypedQuery(q);
    return replaceUrl({ ...filters, q }, assetId);
  };
  const setFilters = (nextFilters: AssetListFilters) => {
    setTypedQuery(nextFilters.q);
    return replaceUrl(nextFilters, assetId);
  };
  const openAsset = (id: string) => replaceUrl(filters, id);
  const closeAsset = () => replaceUrl(filters, null);

  return {
    isReady: router.isReady,
    filters,
    assetId,
    setQuery,
    setFilters,
    openAsset,
    closeAsset,
  };
}
