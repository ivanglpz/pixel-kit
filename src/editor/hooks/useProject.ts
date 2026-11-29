import { skipToken, useQuery } from "@tanstack/react-query";
import type { IProject, IProjectWithData } from "@/db/schemas/types";
import { fetchProjectDocument } from "@/services/projects";
import type { DocumentState } from "../core/document";
import type { LoadResult } from "../core/serializer";
import { loadProjectJson, wireToDocument } from "../bridge/pure-core";
import { NEVER_STALE_TIME } from "../constants/cache";

export type ProjectSummary = IProject;

export interface ProjectDetail {
  readonly summary: ProjectSummary;
  readonly doc: DocumentState;
  readonly droppedCount: number;
}

export const PROJECT_QUERY_KEY = "project";
export const PROJECTS_ORGS_QUERY_KEY = "projects_orgs";

function toLoadedDetail(
  summary: ProjectSummary,
  loaded: LoadResult,
  serverDroppedCount: number,
): ProjectDetail {
  if (loaded.kind === "invalid") {
    throw new Error(`The project data couldn't be read (${loaded.reason})`);
  }
  return {
    summary,
    doc: loaded.doc,
    droppedCount: serverDroppedCount + loaded.dropped.length,
  };
}

export function toProjectDetail(project: IProjectWithData): ProjectDetail {
  const { data, ...summary } = project;
  return toLoadedDetail(summary, loadProjectJson(data), 0);
}

export async function loadProjectDetail(
  projectId: string,
  signal: AbortSignal | null,
): Promise<ProjectDetail> {
  const payload = await fetchProjectDocument(projectId, signal);
  return toLoadedDetail(
    payload.summary,
    wireToDocument(payload.document),
    payload.droppedCount,
  );
}

export function useProject(projectId: string | null) {
  return useQuery({
    queryKey: [PROJECT_QUERY_KEY, projectId],
    queryFn:
      projectId === null
        ? skipToken
        : ({ signal }) => loadProjectDetail(projectId, signal),
    staleTime: NEVER_STALE_TIME,
    refetchOnWindowFocus: false,
    structuralSharing: false,
  });
}
