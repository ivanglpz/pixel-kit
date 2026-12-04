import {
  ProjectSlugRejectedError,
  updateProjectSlug,
  type ProjectSlugPayload,
  type ProjectSlugReason,
} from "@/editor/services/project-document";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { patchProjectCaches } from "./project-cache";

export function readRejection(error: unknown): ProjectSlugReason | null {
  return error instanceof ProjectSlugRejectedError ? error.reason : null;
}

export function useSetProjectSlug() {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: ProjectSlugPayload) => updateProjectSlug(payload),
    onSuccess: (saved, payload) =>
      patchProjectCaches(queryClient, payload._id, saved),
    onError: (error) => {
      if (readRejection(error) === null) toast.error(t("updateFailed"));
    },
  });

  return {
    save: mutation.mutate,
    reset: mutation.reset,
    isPending: mutation.isPending,
    reason: readRejection(mutation.error),
  };
}
