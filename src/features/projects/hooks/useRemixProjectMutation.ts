import { track } from "@/analytics/client";
import { remixProject } from "@/features/projects/services/projects";
import { PROJECTS_ORGS_QUERY_KEY } from "@/hooks/useProjects";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const REMIX_MUTATION_KEY = ["remix-project-mutation"] as const;

export function useRemixProjectMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: REMIX_MUTATION_KEY,
    mutationFn: remixProject,
    onSuccess: () => {
      track("project_remixed");
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
    },
  });
}
