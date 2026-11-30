import { PROJECT_QUERY_KEY, useTabs } from "@/editor/projects";
import { editorSessions } from "@/editor/sessions";
import { track } from "@/analytics/client";
import {
  createProject,
  deleteProject,
  duplicateProject,
} from "@/features/projects/services/projects";
import { buildProjectHref } from "@/utils/projectList";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { PROJECTS_ORGS_QUERY_KEY } from "@/hooks/useProjects";
import { ASSETS_QUERY_KEY, ASSET_FACETS_QUERY_KEY } from "@/features/assets";

export function useCreateProject() {
  const t = useTranslations("toasts");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addTab } = useTabs();

  return useMutation({
    mutationFn: createProject,
    onSuccess: (project) => {
      track("project_created");
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
      addTab(project);
      void router.push(buildProjectHref(project._id));
      toast.success(t("projectCreated"));
    },
  });
}

export function useDuplicateProject() {
  const t = useTranslations("toasts");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addTab } = useTabs();

  return useMutation({
    mutationFn: duplicateProject,
    onSuccess: (copy) => {
      track("project_duplicated");
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
      toast.success(t("projectDuplicated"), {
        action: {
          label: t("open"),
          onClick: () => {
            addTab(copy);
            void router.push(buildProjectHref(copy._id));
          },
        },
      });
    },
    onError: () => toast.error(t("duplicateFailed")),
  });
}

export function useDeleteProject() {
  const t = useTranslations("toasts");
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
      toast.success(t("projectDeleted"));
    },
  });
}
