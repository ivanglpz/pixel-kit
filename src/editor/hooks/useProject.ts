import { IProject } from "@/db/schemas/types";
import { fetchProjectById } from "@/services/projects";
import { skipToken, useQuery } from "@tanstack/react-query";
import type { DocumentState } from "../core/document";
import { loadProjectJson } from "../core/serializer";

export type ProjectSummary = Omit<IProject, "data">;

export interface ProjectDetail {
  readonly summary: ProjectSummary;
  readonly doc: DocumentState;
}

export const PROJECT_QUERY_KEY = "project";

async function loadProjectDetail(projectId: string): Promise<ProjectDetail> {
  const { data, ...summary } = await fetchProjectById(projectId);
  const loaded = loadProjectJson(data);
  if (loaded.kind === "invalid") {
    throw new Error(`The project data couldn't be read (${loaded.reason})`);
  }
  return { summary, doc: loaded.doc };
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
