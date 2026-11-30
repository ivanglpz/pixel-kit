import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { v4 as createId } from "uuid";
import { track } from "@/services/analytics";
import { fetchGuestTemplate } from "@/services/guestProjects";
import {
  fetchPublicPage,
  fetchPublicProjectIndex,
} from "@/services/publicProjects";
import { guestProjectStorage } from "@/stores/guestProject";
import { wireToDocument } from "../bridge/pure-core";
import { editorSessions } from "../bridge/registry";
import { NEVER_STALE_TIME } from "../constants/cache";
import {
  GUEST_SESSION_ID,
  GUEST_STORAGE_TOAST_ID,
  GUEST_TEMPLATE_QUERY_KEY,
  GUEST_TEMPLATE_RETRY_COUNT,
} from "../constants/guest";
import type { DocumentState } from "../core/document";
import {
  combinePageDocuments,
  createEmptyGuestDocument,
  createGuestRecord,
  readGuestRecord,
  type GuestRecord,
} from "../utils/guestRecord";
import { detachVariableBindings } from "../core/variables/detach";
import { resolveGuestSource, type GuestSource } from "../utils/guestSource";

export type GuestStorageStatus = "saved" | "unavailable";

export type GuestProjectState =
  | { readonly kind: "loading" }
  | {
      readonly kind: "ready";
      readonly record: GuestRecord;
      readonly storage: GuestStorageStatus;
    }
  | { readonly kind: "error" };

interface GuestOrigin {
  readonly name: string;
  readonly doc: DocumentState;
  readonly remixFailed: boolean;
}

type GuestBoot =
  | {
      readonly kind: "stored";
      readonly record: GuestRecord;
      readonly doc: DocumentState;
      readonly storage: GuestStorageStatus;
    }
  | {
      readonly kind: "new";
      readonly source: GuestSource;
      readonly origin: GuestOrigin;
      readonly storage: GuestStorageStatus;
    };

const LOADING: GuestProjectState = { kind: "loading" };

async function loadTemplate(
  queryClient: QueryClient,
): Promise<{ readonly name: string; readonly doc: DocumentState } | null> {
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
): Promise<{ readonly name: string; readonly doc: DocumentState } | null> {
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

async function loadOrigin(
  source: GuestSource,
  queryClient: QueryClient,
  signal: AbortSignal,
  fallbackName: string,
  fallbackPageId: string,
): Promise<GuestOrigin> {
  const remix =
    source.kind === "remix" ? await loadRemix(source.projectId, signal) : null;
  if (remix !== null) return { ...remix, remixFailed: false };
  const template = await loadTemplate(queryClient);
  const remixFailed = source.kind === "remix";
  if (template !== null) return { ...template, remixFailed };
  return {
    name: fallbackName,
    doc: createEmptyGuestDocument(fallbackPageId),
    remixFailed,
  };
}

async function bootGuestProject(
  source: GuestSource,
  queryClient: QueryClient,
  signal: AbortSignal,
  fallbackName: string,
): Promise<GuestBoot> {
  const stored = await guestProjectStorage.load();
  const storage: GuestStorageStatus =
    stored.kind === "ok" ? "saved" : "unavailable";
  const read = readGuestRecord(stored.value);
  if (read !== null) {
    return {
      kind: "stored",
      record: read.record,
      doc: detachVariableBindings(read.doc),
      storage,
    };
  }
  const origin = await loadOrigin(
    source,
    queryClient,
    signal,
    fallbackName,
    createId(),
  );
  return {
    kind: "new",
    source,
    origin: { ...origin, doc: detachVariableBindings(origin.doc) },
    storage,
  };
}

function openGuestSession(doc: DocumentState) {
  const opened = editorSessions.open(GUEST_SESSION_ID, doc);
  if (opened.kind !== "restore-failed") return opened.core;
  editorSessions.close(GUEST_SESSION_ID);
  const reopened = editorSessions.open(GUEST_SESSION_ID, doc);
  if (reopened.kind === "restore-failed") {
    throw new Error("The guest session couldn't be opened");
  }
  return reopened.core;
}

export function useGuestProject(): GuestProjectState & {
  readonly retry: () => void;
} {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("editor.guest");
  const [state, setState] = useState<GuestProjectState>(LOADING);
  const [attempt, setAttempt] = useState(0);

  const routeSource = resolveGuestSource(router.query.remix);
  const remixProjectId =
    routeSource.kind === "remix" ? routeSource.projectId : null;
  const fallbackName = t("untitled");

  const retry = () => {
    setState(LOADING);
    setAttempt((current) => current + 1);
  };

  const warnStorage = (storage: GuestStorageStatus) => {
    if (storage === "unavailable") {
      toast.error(t("toasts.storageUnavailable"), {
        id: GUEST_STORAGE_TOAST_ID,
      });
    }
  };

  const finishBoot = useEffectEvent(async (boot: GuestBoot) => {
    if (boot.kind === "stored") {
      openGuestSession(boot.doc);
      warnStorage(boot.storage);
      setState({ kind: "ready", record: boot.record, storage: boot.storage });
      return;
    }
    const core = openGuestSession(boot.origin.doc);
    if (boot.origin.remixFailed) toast.error(t("toasts.remixUnavailable"));
    const record = createGuestRecord({
      name: boot.origin.name,
      source: boot.source,
      doc: core.getSnapshot().doc,
      now: Date.now(),
    });
    const written = await guestProjectStorage.save(record);
    track("guest_started", { source: boot.source.kind });
    const storage = written.kind === "ok" ? "saved" : "unavailable";
    warnStorage(storage);
    setState({ kind: "ready", record, storage });
  });

  const failBoot = useEffectEvent(() => setState({ kind: "error" }));

  useEffect(() => {
    if (!router.isReady) return;
    const controller = new AbortController();
    const source: GuestSource =
      remixProjectId === null
        ? { kind: "template" }
        : { kind: "remix", projectId: remixProjectId };
    bootGuestProject(source, queryClient, controller.signal, fallbackName)
      .then((boot) =>
        controller.signal.aborted ? undefined : finishBoot(boot),
      )
      .catch(() => {
        if (!controller.signal.aborted) failBoot();
      });
    return () => controller.abort();
  }, [router.isReady, remixProjectId, queryClient, fallbackName, attempt]);

  return { ...state, retry };
}
