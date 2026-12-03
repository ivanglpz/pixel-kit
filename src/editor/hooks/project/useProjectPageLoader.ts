import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "sonner";
import { ProjectPageMovedError } from "@/editor/services/project-document";
import { reportError } from "@/utils/report-error";
import type { DocumentState } from "@/editor/core/document";
import type { EditorCore, EditorSnapshot } from "@/editor/core/session";
import {
  getCurrentPage,
  getPage,
  isPagePending,
} from "@/editor/bridge/pure-core";
import { useCore } from "@/editor/bridge/CoreContext";
import { editorSessions } from "@/editor/bridge/registry";
import { useCoreSelector } from "@/editor/bridge/useCoreSelector";
import type {
  ProjectPageLoad,
  ProjectPageLoadStatus,
} from "./project-page-load-context";
import {
  applyLoadedPage,
  loadProjectPage,
  PROJECT_QUERY_KEY,
  type LoadedProjectPage,
  type ProjectDetail,
} from "./useProject";
import { PROJECT_REVISION_QUERY_KEY } from "./useProjectRevision";

const MAX_PAGE_ATTEMPTS = 3;

interface PageLoadContext {
  readonly queryClient: QueryClient;
  readonly projectId: string;
  readonly core: EditorCore;
  readonly signal: AbortSignal;
  readonly onDropped: (count: number) => void;
  readonly onFailed: (pageId: string) => void;
}

interface LoadFailures {
  readonly projectId: string;
  readonly attempt: number;
  readonly pageIds: readonly string[];
}

function selectCurrentPageId(snapshot: EditorSnapshot): string | null {
  return snapshot.doc.currentPageId;
}

function selectIsCurrentPagePending(snapshot: EditorSnapshot): boolean {
  const page = getCurrentPage(snapshot.doc);
  return page !== null && isPagePending(page);
}

function readBaseline(
  queryClient: QueryClient,
  projectId: string,
): ProjectDetail | null {
  const detail = queryClient.getQueryData<ProjectDetail>([
    PROJECT_QUERY_KEY,
    projectId,
  ]);
  return detail === undefined ? null : detail;
}

function needsLoad(
  doc: DocumentState,
  baseline: DocumentState,
  pageId: string,
): boolean {
  const current = getPage(doc, pageId);
  const saved = getPage(baseline, pageId);
  return (
    current !== null &&
    (isPagePending(current) || (saved !== null && isPagePending(saved)))
  );
}

function nextPageToLoad(
  doc: DocumentState,
  baseline: DocumentState,
  skipped: readonly string[],
): string | null {
  const candidates = [
    ...(doc.currentPageId === null ? [] : [doc.currentPageId]),
    ...doc.pages
      .filter((page) => page.role === "components")
      .map((page) => page.id),
    ...doc.pages.map((page) => page.id),
  ];
  const next = candidates.find(
    (pageId) => !skipped.includes(pageId) && needsLoad(doc, baseline, pageId),
  );
  return next === undefined ? null : next;
}

function storeMovedRevision(
  queryClient: QueryClient,
  projectId: string,
  rev: number,
) {
  queryClient.setQueryData<number>(
    [PROJECT_REVISION_QUERY_KEY, projectId],
    (previous) => (previous === undefined ? rev : Math.max(previous, rev)),
  );
}

async function fetchPage(
  context: PageLoadContext,
  pageId: string,
  rev: number,
  attemptsLeft: number,
): Promise<LoadedProjectPage> {
  try {
    return await loadProjectPage(
      context.projectId,
      pageId,
      rev,
      context.signal,
    );
  } catch (error) {
    if (!(error instanceof ProjectPageMovedError) || attemptsLeft <= 1) {
      throw error;
    }
    storeMovedRevision(context.queryClient, context.projectId, error.rev);
    return fetchPage(context, pageId, error.rev, attemptsLeft - 1);
  }
}

async function resolvePage(
  context: PageLoadContext,
  baseline: ProjectDetail,
  pageId: string,
): Promise<LoadedProjectPage> {
  const saved = getPage(baseline.doc, pageId);
  if (saved !== null && !isPagePending(saved)) {
    return {
      pageId,
      rev: baseline.summary.rev,
      hydration: { rootIds: saved.rootIds, nodes: saved.nodes },
      droppedCount: 0,
    };
  }
  return fetchPage(context, pageId, baseline.summary.rev, MAX_PAGE_ATTEMPTS);
}

function applyPage(context: PageLoadContext, page: LoadedProjectPage): boolean {
  const { queryClient, projectId, core } = context;
  if (context.signal.aborted || editorSessions.get(projectId) !== core) {
    return false;
  }
  const baseline = readBaseline(queryClient, projectId);
  if (baseline === null) return false;
  const next = applyLoadedPage(baseline, page);
  const saved = getPage(next.doc, page.pageId);
  const live = getPage(core.getSnapshot().doc, page.pageId);
  queryClient.setQueryData<ProjectDetail>([PROJECT_QUERY_KEY, projectId], next);
  if (live !== null && isPagePending(live)) {
    core.hydratePage(
      page.pageId,
      saved === null || isPagePending(saved)
        ? page.hydration
        : { rootIds: saved.rootIds, nodes: saved.nodes },
    );
    core.dispatch({
      kind: "syncVariables",
      pageId: page.pageId,
      nodeIds: null,
    });
  }
  if (page.droppedCount > 0) context.onDropped(page.droppedCount);
  return !needsLoad(core.getSnapshot().doc, next.doc, page.pageId);
}

async function loadPage(
  context: PageLoadContext,
  baseline: ProjectDetail,
  pageId: string,
): Promise<boolean> {
  try {
    const page = await resolvePage(context, baseline, pageId);
    return applyPage(context, page);
  } catch (error) {
    if (context.signal.aborted) return false;
    reportError("The project page couldn't be loaded:", error);
    context.onFailed(pageId);
    return true;
  }
}

async function loadPendingPages(
  context: PageLoadContext,
  skipped: readonly string[],
): Promise<void> {
  const baseline = readBaseline(context.queryClient, context.projectId);
  if (baseline === null) return;
  const pageId = nextPageToLoad(
    context.core.getSnapshot().doc,
    baseline.doc,
    skipped,
  );
  if (pageId === null) return;
  const canContinue = await loadPage(context, baseline, pageId);
  if (!canContinue) return;
  return loadPendingPages(context, [...skipped, pageId]);
}

function addFailure(
  previous: LoadFailures | null,
  projectId: string,
  attempt: number,
  pageId: string,
): LoadFailures {
  const pageIds =
    previous !== null &&
    previous.projectId === projectId &&
    previous.attempt === attempt
      ? previous.pageIds
      : [];
  return { projectId, attempt, pageIds: [...pageIds, pageId] };
}

function toLoadStatus(
  isCurrentPagePending: boolean,
  hasFailed: boolean,
): ProjectPageLoadStatus {
  if (!isCurrentPagePending) return "ready";
  return hasFailed ? "error" : "loading";
}

function hasPageFailed(
  failures: LoadFailures | null,
  projectId: string | null,
  attempt: number,
  currentPageId: string | null,
): boolean {
  return (
    failures !== null &&
    failures.projectId === projectId &&
    failures.attempt === attempt &&
    currentPageId !== null &&
    failures.pageIds.includes(currentPageId)
  );
}

function useLoadPendingPages(
  projectId: string | null,
  currentPageId: string | null,
  attempt: number,
  setFailures: Dispatch<SetStateAction<LoadFailures | null>>,
) {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();
  const core = useCore();

  useEffect(() => {
    if (projectId === null) return;
    const controller = new AbortController();
    void loadPendingPages(
      {
        queryClient,
        projectId,
        core,
        signal: controller.signal,
        onDropped: (count) => toast.error(t("elementsDropped", { count })),
        onFailed: (pageId) =>
          setFailures((previous) =>
            addFailure(previous, projectId, attempt, pageId),
          ),
      },
      [],
    );
    return () => controller.abort();
  }, [queryClient, projectId, core, currentPageId, attempt, t, setFailures]);
}

export function useProjectPageLoader(
  projectId: string | null,
): ProjectPageLoad {
  const currentPageId = useCoreSelector("doc", selectCurrentPageId);
  const isCurrentPagePending = useCoreSelector(
    "doc",
    selectIsCurrentPagePending,
  );
  const [attempt, setAttempt] = useState(0);
  const [failures, setFailures] = useState<LoadFailures | null>(null);

  const hasFailed = hasPageFailed(failures, projectId, attempt, currentPageId);
  const status = toLoadStatus(isCurrentPagePending, hasFailed);

  const retry = () => setAttempt((previous) => previous + 1);

  useLoadPendingPages(projectId, currentPageId, attempt, setFailures);

  return { status, retry };
}
