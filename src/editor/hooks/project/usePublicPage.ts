import {
  queryOptions,
  skipToken,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { fetchPublicPage } from "@/editor/services/public-projects";
import type { PublicPageEntry } from "@/domain/public-project";
import type { DocumentState } from "@/editor/core/document";
import { wireToDocument } from "@/editor/bridge/pure-core";
import { NEVER_STALE_TIME } from "@/editor/constants/cache";

export const PUBLIC_PAGE_QUERY_KEY = "public_page";

async function loadPublicPage(
  projectId: string,
  pageId: string,
  rev: number,
  signal: AbortSignal,
): Promise<DocumentState> {
  const payload = await fetchPublicPage(projectId, pageId, rev, signal);
  const loaded = wireToDocument(payload.document);
  if (loaded.kind === "invalid") {
    throw new Error(`The public page couldn't be read (${loaded.reason})`);
  }
  return loaded.doc;
}

function publicPageQuery(
  projectId: string,
  pageId: string | null,
  rev: number,
) {
  return queryOptions({
    queryKey: [PUBLIC_PAGE_QUERY_KEY, projectId, pageId, rev],
    queryFn:
      pageId === null
        ? skipToken
        : ({ signal }) => loadPublicPage(projectId, pageId, rev, signal),
    staleTime: NEVER_STALE_TIME,
    refetchOnWindowFocus: false,
    structuralSharing: false,
  });
}

export function usePublicPage(
  projectId: string,
  pageId: string | null,
  rev: number,
) {
  return useQuery(publicPageQuery(projectId, pageId, rev));
}

export function usePrefetchPublicPages(
  projectId: string,
  pages: readonly PublicPageEntry[],
  rev: number,
  isCurrentPageReady: boolean,
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isCurrentPageReady) return;
    const controller = new AbortController();
    void pages.reduce<Promise<void>>(
      (previous, page) =>
        previous.then(() =>
          controller.signal.aborted
            ? undefined
            : queryClient.prefetchQuery(
                publicPageQuery(projectId, page.id, rev),
              ),
        ),
      Promise.resolve(),
    );
    return () => controller.abort();
  }, [queryClient, projectId, pages, rev, isCurrentPageReady]);
}
