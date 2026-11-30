import { fetchPublicGalleryPage } from "@/features/public-gallery/services/public-gallery";
import type { PublicGalleryPage } from "@/domain/organization-visibility";
import {
  useInfiniteQuery,
  type InfiniteData,
  type QueryKey,
} from "@tanstack/react-query";

export const PUBLIC_GALLERY_QUERY_KEY = "public-gallery";

const PUBLIC_GALLERY_STALE_TIME_MS = 60 * 1000;

export function usePublicGalleryProjects(
  slug: string,
  firstPage: PublicGalleryPage,
) {
  const query = useInfiniteQuery<
    PublicGalleryPage,
    Error,
    InfiniteData<PublicGalleryPage, string | null>,
    QueryKey,
    string | null
  >({
    queryKey: [PUBLIC_GALLERY_QUERY_KEY, slug],
    queryFn: ({ pageParam, signal }) =>
      pageParam === null
        ? Promise.resolve(firstPage)
        : fetchPublicGalleryPage(slug, pageParam, signal),
    initialPageParam: null,
    initialData: { pages: [firstPage], pageParams: [null] },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: PUBLIC_GALLERY_STALE_TIME_MS,
  });

  return {
    projects: query.data.pages.flatMap((page) => page.projects),
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    hasLoadMoreError: query.isFetchNextPageError,
    loadMore: () => query.fetchNextPage(),
  };
}
