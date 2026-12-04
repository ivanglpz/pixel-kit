import {
  updateProject,
  type ProjectCoverPayload,
} from "@/editor/services/project-document";
import { editorSessions } from "@/editor/bridge/registry";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { patchProjectCaches } from "./project-cache";

export function pageToShow(payload: ProjectCoverPayload): string | null {
  return payload.coverPageId;
}

export function useSetProjectCover() {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProjectCoverPayload) => updateProject(payload),
    onSuccess: (_updated, payload) => {
      patchProjectCaches(queryClient, payload._id, {
        coverPageId: payload.coverPageId,
      });
      const pageId = pageToShow(payload);
      if (pageId === null) return;
      editorSessions.get(payload._id)?.dispatch({ kind: "setPage", pageId });
    },
    onError: () => toast.error(t("updateFailed")),
  });
}
