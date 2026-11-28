import { ProjectConflictError } from "@/services/projects";
import { useEffect } from "react";
import { useCore } from "../bridge/CoreContext";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useProject } from "../hooks/useProject";
import { useRouteProjectId } from "../hooks/useRouteProjectId";
import { useSaveChanges } from "../hooks/useSaveChanges";
import { createIdleDebounce } from "../utils/idle";

const AUTOSAVE_DELAY_MS = 3000;
const AUTOSAVE_RETRY_DELAY_MS = 15000;

export function Autosave() {
  const core = useCore();
  const projectId = useRouteProjectId();

  const hasUnsavedChanges = useCoreSelector(
    "doc",
    (snapshot) => snapshot.doc.version !== snapshot.doc.savedVersion,
  );
  const project = useProject(projectId);
  const saveChanges = useSaveChanges();

  const hasUnreadableNodes = (project.data?.droppedCount ?? 0) > 0;
  const hasConflict = saveChanges.error instanceof ProjectConflictError;
  const canSave =
    projectId !== null &&
    hasUnsavedChanges &&
    !hasUnreadableNodes &&
    !hasConflict &&
    !saveChanges.isPending;
  const delay = saveChanges.isError
    ? AUTOSAVE_RETRY_DELAY_MS
    : AUTOSAVE_DELAY_MS;
  const { mutate } = saveChanges;

  useEffect(() => {
    if (!canSave) return;
    const debounce = createIdleDebounce(
      () => mutate({ projectId, core }),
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
      if (document.visibilityState === "hidden") mutate({ projectId, core });
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [canSave, projectId, core, mutate]);

  return null;
}
