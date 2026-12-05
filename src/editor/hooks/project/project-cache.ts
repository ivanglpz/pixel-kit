import type { IProject } from "@/domain/types";
import type { QueryClient } from "@tanstack/react-query";
import { PROJECT_QUERY_KEY, type ProjectDetail } from "./useProject";
import { PROJECTS_ORGS_QUERY_KEY } from "@/hooks/useProjects";

type ProjectSummaryPatch =
  | { readonly name: string }
  | { readonly isPublic: boolean }
  | { readonly slug: string; readonly organizationSlug: string | null }
  | { readonly coverPageId: string | null }
  | { readonly prompt: string };

export function patchProjectCaches(
  queryClient: QueryClient,
  projectId: string,
  patch: ProjectSummaryPatch,
): void {
  queryClient.setQueriesData<IProject[]>(
    { queryKey: [PROJECTS_ORGS_QUERY_KEY] },
    (previous) =>
      previous?.map((project) =>
        project._id === projectId ? { ...project, ...patch } : project,
      ),
  );
  void queryClient.invalidateQueries({ queryKey: [PROJECTS_ORGS_QUERY_KEY] });
  queryClient.setQueryData<ProjectDetail>(
    [PROJECT_QUERY_KEY, projectId],
    (previous) =>
      previous === undefined
        ? previous
        : { ...previous, summary: { ...previous.summary, ...patch } },
  );
}
