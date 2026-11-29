import { skipToken, useQuery } from "@tanstack/react-query";
import {
  fetchProjectPage,
  fetchProjectPages,
  ProjectPageMovedError,
  type ProjectSummary,
} from "@/services/projects";
import type { DocumentState, PageHydration } from "../core/document";
import {
  hydratePage,
  pageRowsToDocumentState,
  wireToPageHydration,
} from "../bridge/pure-core";
import { NEVER_STALE_TIME } from "../constants/cache";

export type { ProjectSummary };

export interface ProjectDetail {
  readonly summary: ProjectSummary;
  readonly doc: DocumentState;
  readonly droppedCount: number;
}

export interface LoadedProjectPage {
  readonly pageId: string;
  readonly rev: number;
  readonly hydration: PageHydration;
  readonly droppedCount: number;
}

export const PROJECT_QUERY_KEY = "project";
export const PROJECTS_ORGS_QUERY_KEY = "projects_orgs";

const MAX_DETAIL_ATTEMPTS = 3;

export async function loadProjectIndex(
  projectId: string,
  signal: AbortSignal | null,
): Promise<ProjectDetail> {
  const payload = await fetchProjectPages(projectId, signal);
  return {
    summary: { ...payload.summary, rev: payload.rev },
    doc: pageRowsToDocumentState(payload.pages, payload.currentPageId),
    droppedCount: 0,
  };
}

export async function loadProjectPage(
  projectId: string,
  pageId: string,
  rev: number,
  signal: AbortSignal | null,
): Promise<LoadedProjectPage> {
  const payload = await fetchProjectPage(projectId, pageId, rev, signal);
  const read = wireToPageHydration(payload.document, pageId);
  if (read.kind === "invalid") {
    throw new Error(`The project page couldn't be read (${read.reason})`);
  }
  return {
    pageId,
    rev: payload.rev,
    hydration: read.hydration,
    droppedCount: read.dropped.length,
  };
}

export function applyLoadedPage(
  detail: ProjectDetail,
  page: LoadedProjectPage,
): ProjectDetail {
  return {
    ...detail,
    doc: hydratePage(detail.doc, page.pageId, page.hydration),
    droppedCount: detail.droppedCount + page.droppedCount,
  };
}

async function loadFullDetail(
  projectId: string,
  signal: AbortSignal | null,
  attemptsLeft: number,
): Promise<ProjectDetail> {
  const index = await loadProjectIndex(projectId, signal);
  try {
    const pages = await Promise.all(
      index.doc.pages.map((page) =>
        loadProjectPage(projectId, page.id, index.summary.rev, signal),
      ),
    );
    return pages.reduce(applyLoadedPage, index);
  } catch (error) {
    if (error instanceof ProjectPageMovedError && attemptsLeft > 1) {
      return loadFullDetail(projectId, signal, attemptsLeft - 1);
    }
    throw error;
  }
}

export function loadProjectDetail(
  projectId: string,
  signal: AbortSignal | null,
): Promise<ProjectDetail> {
  return loadFullDetail(projectId, signal, MAX_DETAIL_ATTEMPTS);
}

export function useProject(projectId: string | null) {
  return useQuery({
    queryKey: [PROJECT_QUERY_KEY, projectId],
    queryFn:
      projectId === null
        ? skipToken
        : ({ signal }) => loadProjectIndex(projectId, signal),
    staleTime: NEVER_STALE_TIME,
    refetchOnWindowFocus: false,
    structuralSharing: false,
  });
}
