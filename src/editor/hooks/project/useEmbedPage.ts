import { queryOptions, useQuery } from "@tanstack/react-query";
import { wireToDocument } from "@/editor/bridge/pure-core";
import { NEVER_STALE_TIME } from "@/editor/constants/cache";
import type { DocumentState } from "@/editor/core/document";
import { EmbedFetchError, fetchEmbedPage } from "@/editor/services/embed";

export const EMBED_PAGE_QUERY_KEY = "embed_page";

const EMBED_RETRY_COUNT = 2;

export type EmbedPageState =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly doc: DocumentState }
  | { readonly kind: "expired" }
  | { readonly kind: "invalid" }
  | { readonly kind: "error"; readonly retry: () => void };

async function loadEmbedPage(
  token: string,
  signal: AbortSignal,
): Promise<DocumentState> {
  const payload = await fetchEmbedPage(token, signal);
  const loaded = wireToDocument(payload.document);
  if (loaded.kind === "invalid") {
    throw new EmbedFetchError(
      "failed",
      `The embedded page couldn't be read (${loaded.reason})`,
    );
  }
  return loaded.doc;
}

export function shouldRetry(failureCount: number, error: Error): boolean {
  const isFinal =
    error instanceof EmbedFetchError && error.failure !== "failed";
  return !isFinal && failureCount < EMBED_RETRY_COUNT;
}

function embedPageQuery(token: string) {
  return queryOptions({
    queryKey: [EMBED_PAGE_QUERY_KEY, token],
    queryFn: ({ signal }) => loadEmbedPage(token, signal),
    staleTime: NEVER_STALE_TIME,
    refetchOnWindowFocus: false,
    structuralSharing: false,
    retry: shouldRetry,
  });
}

export function failedState(error: Error, retry: () => void): EmbedPageState {
  if (error instanceof EmbedFetchError && error.failure !== "failed") {
    return { kind: error.failure };
  }
  return { kind: "error", retry };
}

export function useEmbedPage(token: string): EmbedPageState {
  const query = useQuery(embedPageQuery(token));
  if (query.data !== undefined) return { kind: "ready", doc: query.data };
  if (query.error !== null) {
    return failedState(query.error, () => void query.refetch());
  }
  return { kind: "loading" };
}
