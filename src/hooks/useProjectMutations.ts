import {
  editorSessions,
  PROJECT_QUERY_KEY,
  PROJECTS_ORGS_QUERY_KEY,
} from "@/editor/projects";
import { ASSET_FACETS_QUERY_KEY, ASSETS_QUERY_KEY } from "@/services/assets";
import {
  createProject,
  deleteProject,
  duplicateProject,
} from "@/services/projects";
import { buildProjectHref } from "@/utils/projectList";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { toast } from "sonner";
import { useTabs } from "./useTabs";

export function useCreateProject() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addTab } = useTabs();

  return useMutation({
    mutationFn: createProject,
    onSuccess: (project) => {
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
      addTab(project);
      void router.push(buildProjectHref(project._id));
      toast.success("Project created");
    },
  });
}

export function useDuplicateProject() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addTab } = useTabs();

  return useMutation({
    mutationFn: duplicateProject,
    onSuccess: (copy) => {
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
      toast.success("Project duplicated", {
        action: {
          label: "Open",
          onClick: () => {
            addTab(copy);
            void router.push(buildProjectHref(copy._id));
          },
        },
      });
    },
    onError: () => toast.error("Couldn't duplicate the project"),
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  const { removeTab } = useTabs();

  return useMutation({
    mutationFn: async (projectId: string) => {
      await deleteProject(projectId);
      return projectId;
    },
    onSuccess: (projectId) => {
      removeTab(projectId);
      editorSessions.close(projectId);
      queryClient.removeQueries({ queryKey: [PROJECT_QUERY_KEY, projectId] });
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
      void queryClient.invalidateQueries({ queryKey: [ASSETS_QUERY_KEY] });
      void queryClient.invalidateQueries({
        queryKey: [ASSET_FACETS_QUERY_KEY],
      });
      toast.success("Project deleted");
    },
  });
}
