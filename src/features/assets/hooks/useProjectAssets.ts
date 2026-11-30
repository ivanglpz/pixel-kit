import type { AssetSort } from "@/domain/assets";
import { useInfiniteQuery } from "@tanstack/react-query";
import { assetPagesQueryOptions } from "./asset-pages-query";

export function useProjectAssets(projectId: string | null, sort: AssetSort) {
  return useInfiniteQuery(
    assetPagesQueryOptions(
      [{ kind: "project", projectId }, { sort }],
      projectId === null
        ? null
        : {
            scope: { kind: "project", projectId },
            types: [],
            uploadedBy: null,
            usage: "all",
            sort,
          },
    ),
  );
}
