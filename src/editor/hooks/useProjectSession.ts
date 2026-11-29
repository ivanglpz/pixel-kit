import { useEffect } from "react";
import { toast } from "sonner";
import { editorSessions } from "../bridge/registry";
import { useProject } from "./useProject";

export function useProjectSession(projectId: string | null) {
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
        toast.error(`${droppedCount} elements couldn't be loaded`);
      }
      return;
    }

    toast.error(
      "Your unsaved changes couldn't be restored. The saved version was opened.",
    );
    editorSessions.close(projectId);
    editorSessions.open(projectId, doc);
  }, [projectId, doc, droppedCount]);

  return project;
}
