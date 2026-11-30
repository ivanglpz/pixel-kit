import {
  updateProject,
  type ProjectVisibilityPayload,
} from "@/editor/services/project-document";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { patchProjectCaches } from "./project-cache";

export function useSetProjectVisibility() {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProjectVisibilityPayload) => updateProject(payload),
    onSuccess: (_updated, payload) =>
      patchProjectCaches(queryClient, payload._id, {
        isPublic: payload.isPublic,
      }),
    onError: () => toast.error(t("updateFailed")),
  });
}
