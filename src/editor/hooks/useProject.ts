import type { IProject } from "@/db/schemas/types";
import { fetchProjectById } from "@/services/projects";
import { skipToken, useQuery } from "@tanstack/react-query";
import type { DocumentState } from "../core/document";
import { loadProjectJson } from "../bridge/pure-core";
import { NEVER_STALE_TIME } from "../constants/cache";

export type ProjectSummary = Omit<IProject, "data">;

export interface ProjectDetail {
  readonly summary: ProjectSummary;
  readonly doc: DocumentState;
  readonly droppedCount: number;
}

export const PROJECT_QUERY_KEY = "project";
export const PROJECTS_ORGS_QUERY_KEY = "projects_orgs";

export function toProjectDetail(project: IProject): ProjectDetail {
  const { data, ...summary } = project;
  const loaded = loadProjectJson(data);
  if (loaded.kind === "invalid") {
    throw new Error(`The project data couldn't be read (${loaded.reason})`);
  }
  return { summary, doc: loaded.doc, droppedCount: loaded.dropped.length };
}

export async function loadProjectDetail(
  projectId: string,
  signal: AbortSignal | null,
): Promise<ProjectDetail> {
  return toProjectDetail(await fetchProjectById(projectId, signal));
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
