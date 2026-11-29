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
import posthog from "posthog-js";
import { toast } from "sonner";
import { useTabs } from "./useTabs";
import { useTranslations } from "next-intl";

export function useCreateProject() {
  const t = useTranslations("toasts");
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
      posthog.capture("project_created");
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
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
      posthog.capture("project_duplicated");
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
      posthog.capture("project_deleted");
      toast.success(t("projectDeleted"));
    },
  });
}
