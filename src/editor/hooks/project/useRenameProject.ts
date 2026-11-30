import {
  updateProject,
  type RenameProjectPayload,
} from "@/editor/services/project-document";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { patchProjectCaches } from "./project-cache";

export function useRenameProject() {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RenameProjectPayload) => updateProject(payload),
    onSuccess: (_updated, payload) =>
      patchProjectCaches(queryClient, payload._id, { name: payload.name }),
    onError: () => toast.error(t("updateFailed")),
  });
}
