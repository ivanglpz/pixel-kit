import {
  parseAssetListUrl,
  readAssetIdParam,
  type AssetListFilters,
} from "@/utils/assetList";
import { buildOrganizationAssetsHref } from "@/utils/organizationRoutes";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

const SHALLOW_REPLACE = { shallow: true, scroll: false } as const;

export function useAssetListQuery(organizationId: string) {
  const router = useRouter();

  const [typedQuery, setTypedQuery] = useState<string | null>(null);

  useEffect(() => {
    const handleRouteChange = (
      _url: string,
      options: { readonly shallow: boolean },
    ) => {
      if (!options.shallow) setTypedQuery(null);
    };
    router.events.on("routeChangeStart", handleRouteChange);
    return () => router.events.off("routeChangeStart", handleRouteChange);
  }, [router.events]);

  const urlFilters = parseAssetListUrl(router.query);
  const filters: AssetListFilters =
    typedQuery === null ? urlFilters : { ...urlFilters, q: typedQuery };
  const assetId = readAssetIdParam(router.query.asset);

  const replaceUrl = (
    nextFilters: AssetListFilters,
    nextAssetId: string | null,
  ) =>
    router.replace(
      buildOrganizationAssetsHref(organizationId, nextFilters, nextAssetId),
      undefined,
      SHALLOW_REPLACE,
    );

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

  return { filters, assetId, setQuery, setFilters, openAsset, closeAsset };
}
