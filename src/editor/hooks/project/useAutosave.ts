import { ProjectConflictError } from "@/editor/services/project-document";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";
import { editorSessions } from "@/editor/bridge/registry";
import { useCore } from "@/editor/bridge/CoreContext";
import { useCoreSelector } from "@/editor/bridge/useCoreSelector";
import {
  useProject,
  type ProjectDetail,
  PROJECT_QUERY_KEY,
} from "./useProject";
import { useRouteProjectId } from "./useRouteProjectId";
import type { EditorCore } from "@/editor/core/session";
import type { SaveChanges } from "./useSaveChanges";
import { createIdleDebounce } from "./idle-debounce";

const AUTOSAVE_DELAY_MS = 3000;
const AUTOSAVE_RETRY_DELAY_MS = 15000;

function hasAnyUnsavedChanges(): boolean {
  return editorSessions
    .getSnapshot()
    .liveIds.some(
      (projectId) =>
        editorSessions.get(projectId)?.hasUnsavedChanges() ?? false,
    );
}

export function useAutosave(saveChanges: SaveChanges, isPaused: boolean) {
  const queryClient = useQueryClient();
  const core = useCore();
  const projectId = useRouteProjectId();

  const hasUnsavedChanges = useCoreSelector(
    "doc",
    (snapshot) => snapshot.doc.version !== snapshot.doc.savedVersion,
  );
  const project = useProject(projectId);

  const hasUnreadableNodes =
    project.data !== undefined && project.data.droppedCount > 0;
  const hasConflict = saveChanges.error instanceof ProjectConflictError;
  const canSave =
    projectId !== null &&
    hasUnsavedChanges &&
    !hasUnreadableNodes &&
    !hasConflict &&
    !isPaused &&
    !saveChanges.isPending;
  const delay = saveChanges.isError
    ? AUTOSAVE_RETRY_DELAY_MS
    : AUTOSAVE_DELAY_MS;
  const { mutate } = saveChanges;

  const flushPending = useEffectEvent(
    (leftId: string, leftCore: EditorCore) => {
      const liveCore = editorSessions.get(leftId);
      if (liveCore !== null && liveCore !== leftCore) return;
      if (!leftCore.hasUnsavedChanges() || hasConflict || isPaused) return;
      const saved = queryClient.getQueryData<ProjectDetail>([
        PROJECT_QUERY_KEY,
        leftId,
      ]);
      if (saved === undefined || saved.droppedCount > 0) return;
      mutate({ projectId: leftId, core: leftCore, notifiesFailure: true });
    },
  );

  useEffect(() => {
    if (projectId === null) return;
    return () => flushPending(projectId, core);
  }, [projectId, core]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasAnyUnsavedChanges()) event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  useEffect(() => {
    if (!canSave) return;
    const debounce = createIdleDebounce(
      () => mutate({ projectId, core, notifiesFailure: true }),
      delay,
    );
    const unsubscribe = core.subscribe("doc", debounce.schedule);
    debounce.schedule();
    return () => {
      unsubscribe();
      debounce.cancel();
    };
  }, [canSave, projectId, core, delay, mutate]);

  useEffect(() => {
    if (!canSave) return;
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden")
        mutate({ projectId, core, notifiesFailure: true });
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [canSave, projectId, core, mutate]);
}
