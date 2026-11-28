import { IProject } from "@/db/schemas/types";
import { fetchProjectById } from "@/services/projects";
import { skipToken, useQuery } from "@tanstack/react-query";
import type { DocumentState } from "../core/document";
import { loadProjectJson } from "../core/serializer";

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

async function loadProjectDetail(projectId: string): Promise<ProjectDetail> {
  return toProjectDetail(await fetchProjectById(projectId));
}

export function useProject(projectId: string | null) {
  return useQuery({
    queryKey: [PROJECT_QUERY_KEY, projectId],
    queryFn:
      projectId === null ? skipToken : () => loadProjectDetail(projectId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    structuralSharing: false,
  });
}
