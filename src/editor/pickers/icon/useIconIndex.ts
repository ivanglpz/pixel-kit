import { useQuery } from "@tanstack/react-query";
import {
  ICON_CHUNK_RETRY_COUNT,
  ICON_SET_GC_TIME_MS,
  NEVER_STALE_TIME,
} from "@/editor/constants/cache";
import { loadIconIndex } from "@/editor/icon-catalogs/catalogs";
import { readIconIndex } from "@/editor/icon-catalogs/search";
import type { IconIndex } from "@/editor/icon-catalogs/types";

export const ICON_INDEX_QUERY_KEY = "icon_index";

async function fetchIconIndex(): Promise<IconIndex> {
  const index = readIconIndex(await loadIconIndex());
  if (index === null) throw new Error("The icon index has an unknown format");
  return index;
}

export function useIconIndex() {
  return useQuery({
    queryKey: [ICON_INDEX_QUERY_KEY],
    queryFn: fetchIconIndex,
    staleTime: NEVER_STALE_TIME,
    gcTime: ICON_SET_GC_TIME_MS,
    retry: ICON_CHUNK_RETRY_COUNT,
    structuralSharing: false,
  });
}
