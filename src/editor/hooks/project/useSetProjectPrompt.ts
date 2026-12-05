import {
  updateProject,
  type ProjectPromptPayload,
} from "@/editor/services/project-document";
import { track } from "@/analytics/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { patchProjectCaches } from "./project-cache";

export function promptSavedProperties(payload: ProjectPromptPayload) {
  return { has_prompt: payload.prompt !== "" };
}

export function useSetProjectPrompt() {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProjectPromptPayload) => updateProject(payload),
    onSuccess: (_updated, payload) => {
      track("project_prompt_saved", promptSavedProperties(payload));
      patchProjectCaches(queryClient, payload._id, { prompt: payload.prompt });
    },
    onError: () => toast.error(t("updateFailed")),
  });
}
