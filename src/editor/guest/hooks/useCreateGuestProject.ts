import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { v4 as createId } from "uuid";
import { track } from "@/analytics/client";
import { fetchGuestTemplate } from "@/editor/guest/services/guest-projects";
import {
  fetchPublicPage,
  fetchPublicProjectIndex,
} from "@/editor/services/public-projects";
import { guestProjectsStore } from "@/editor/guest/stores/guest-projects";
import { wireToDocument } from "@/editor/bridge/pure-core";
import { NEVER_STALE_TIME } from "@/editor/constants/cache";
import {
  GUEST_STORAGE_TOAST_ID,
  GUEST_TEMPLATE_RETRY_COUNT,
} from "@/editor/constants/guest";
import type { DocumentState } from "@/editor/core/document";
import { detachVariableBindings } from "@/editor/core/variables/detach";
import {
  combinePageDocuments,
  createEmptyGuestDocument,
  createGuestRecord,
} from "@/editor/guest/utils/guest-record";
import type { GuestSource } from "@/editor/guest/utils/guest-source";
import type { GuestEntry } from "@/domain/guest-entry";

const GUEST_TEMPLATE_QUERY_KEY = "guest_template";

interface GuestOrigin {
  readonly name: string;
  readonly doc: DocumentState;
  readonly remixFailed: boolean;
}

interface NamedDocument {
  readonly name: string;
  readonly doc: DocumentState;
}

async function loadTemplate(
  queryClient: QueryClient,
): Promise<NamedDocument | null> {
  try {
    return await queryClient.fetchQuery({
      queryKey: [GUEST_TEMPLATE_QUERY_KEY],
      queryFn: ({ signal }) => fetchGuestTemplate(signal),
      staleTime: NEVER_STALE_TIME,
      retry: GUEST_TEMPLATE_RETRY_COUNT,
    });
  } catch {
    return null;
  }
}

async function loadRemixPage(
  projectId: string,
  pageId: string,
  rev: number,
  signal: AbortSignal,
): Promise<DocumentState> {
  const payload = await fetchPublicPage(projectId, pageId, rev, signal);
  const loaded = wireToDocument(payload.document);
  if (loaded.kind === "invalid") {
    throw new Error(`The remixed page couldn't be read (${loaded.reason})`);
  }
  return loaded.doc;
}

async function loadRemix(
  projectId: string,
  signal: AbortSignal,
): Promise<NamedDocument | null> {
  try {
    const index = await fetchPublicProjectIndex(projectId, signal);
    const docs = await Promise.all(
      index.pages.map((page) =>
        loadRemixPage(projectId, page.id, index.rev, signal),
      ),
    );
    const doc = combinePageDocuments(docs, index.initialPageId);
    return doc === null ? null : { name: index.name, doc };
  } catch {
    return null;
  }
}

interface OriginInput {
  readonly source: GuestSource;
  readonly queryClient: QueryClient;
  readonly signal: AbortSignal;
  readonly fallbackName: string;
}

async function loadOrigin({
  source,
  queryClient,
  signal,
  fallbackName,
}: OriginInput): Promise<GuestOrigin> {
  const remix =
    source.kind === "remix" ? await loadRemix(source.projectId, signal) : null;
  if (remix !== null) return { ...remix, remixFailed: false };
  const template = await loadTemplate(queryClient);
  const remixFailed = source.kind === "remix";
  if (template !== null) return { ...template, remixFailed };
  return {
    name: fallbackName,
    doc: createEmptyGuestDocument(createId()),
    remixFailed,
  };
}

export function useCreateGuestProject() {
  const queryClient = useQueryClient();
  const t = useTranslations("editor.guest");
  const [pendingCount, setPendingCount] = useState(0);

  const isCreating = pendingCount > 0;

  const createProject = async (
    source: GuestSource,
    entry: GuestEntry,
    signal: AbortSignal,
  ): Promise<string | null> => {
    setPendingCount((count) => count + 1);
    try {
      const origin = await loadOrigin({
        source,
        queryClient,
        signal,
        fallbackName: t("untitled"),
      });
      if (signal.aborted) return null;
      const record = createGuestRecord({
        name: origin.name,
        source,
        doc: detachVariableBindings(origin.doc),
        now: Date.now(),
      });
      const written = await guestProjectsStore.create(record);
      track("guest_started", { source: source.kind, entry });
      if (origin.remixFailed) toast.error(t("toasts.remixUnavailable"));
      if (written.kind !== "ok") {
        toast.error(t("toasts.storageUnavailable"), {
          id: GUEST_STORAGE_TOAST_ID,
        });
      }
      return record.importId;
    } finally {
      setPendingCount((count) => count - 1);
    }
  };

  return { createProject, isCreating };
}
