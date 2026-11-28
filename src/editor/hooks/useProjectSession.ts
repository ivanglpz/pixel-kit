import { useEffect } from "react";
import { toast } from "sonner";
import { editorSessions } from "../bridge/registry";
import { useProject } from "./useProject";

export function useProjectSession(projectId: string | null) {
  const project = useProject(projectId);

  const doc = project.data?.doc ?? null;

  useEffect(() => {
    if (projectId === null || doc === null) return;
    const opened = editorSessions.open(projectId, doc);
    if (opened.kind === "opened") return;

    toast.error(
      "Your unsaved changes couldn't be restored. The saved version was opened.",
    );
    editorSessions.close(projectId);
    editorSessions.open(projectId, doc);
  }, [projectId, doc]);

  return project;
}
