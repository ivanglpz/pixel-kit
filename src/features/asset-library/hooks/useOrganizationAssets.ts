import {
  assetPagesQueryOptions,
  toAssetServerFilters,
} from "@/features/assets";
import type { AssetListFilters } from "@/features/assets";
import { useInfiniteQuery } from "@tanstack/react-query";

export function useOrganizationAssets(
  organizationId: string | null,
  filters: AssetListFilters,
) {
  const serverFilters = toAssetServerFilters(filters);
  return useInfiniteQuery(
    assetPagesQueryOptions(
      [{ kind: "organization", organizationId }, serverFilters],
      organizationId === null
        ? null
        : {
            scope: {
              kind: "organization",
              organizationId,
              projectId: serverFilters.projectId,
            },
            types: serverFilters.type === null ? [] : [serverFilters.type],
            uploadedBy: serverFilters.uploadedBy,
            usage: serverFilters.usage,
            sort: serverFilters.sort,
          },
    ),
  );
}
