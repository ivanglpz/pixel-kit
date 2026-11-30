import { useEffect } from "react";
import { toast } from "sonner";
import { editorSessions } from "@/editor/bridge/registry";
import { useProject } from "./useProject";
import { useTranslations } from "next-intl";

export function useProjectSession(projectId: string | null) {
  const t = useTranslations("editor.toasts");
  const project = useProject(projectId);

  const doc = project.data?.doc ?? null;
  const droppedCount =
    project.data === undefined ? null : project.data.droppedCount;

  useEffect(() => {
    if (projectId === null || doc === null) return;
    const opened = editorSessions.open(projectId, doc);
    if (opened.kind === "created" || opened.kind === "reused") {
      if (
        opened.kind === "created" &&
        droppedCount !== null &&
        droppedCount > 0
      ) {
        toast.error(t("elementsDropped", { count: droppedCount }));
      }
      return;
    }

    toast.error(t("restoreFailed"));
    editorSessions.close(projectId);
    editorSessions.open(projectId, doc);
  }, [projectId, doc, droppedCount, t]);

  return project;
}
