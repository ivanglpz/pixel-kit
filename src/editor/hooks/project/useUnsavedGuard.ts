import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { editorSessions } from "@/editor/bridge/registry";
import type { EditorCore } from "@/editor/core/session";
import { PROJECT_QUERY_KEY, type ProjectDetail } from "./useProject";
import { useSaveChanges } from "./useSaveChanges";

interface DirtySession {
  readonly projectId: string;
  readonly core: EditorCore;
}

type GuardState =
  | { readonly kind: "idle" }
  | { readonly kind: "saving" }
  | { readonly kind: "blocked"; readonly proceed: () => void };

const IDLE: GuardState = { kind: "idle" };

function findDirtySessions(projectIds: readonly string[]): DirtySession[] {
  return projectIds.flatMap((projectId) => {
    const core = editorSessions.get(projectId);
    return core !== null && core.hasUnsavedChanges()
      ? [{ projectId, core }]
      : [];
  });
}

export function useUnsavedGuard() {
  const queryClient = useQueryClient();

  const [state, setState] = useState<GuardState>(IDLE);

  const saveChanges = useSaveChanges();

  const { mutateAsync } = saveChanges;

  const isReadable = (projectId: string) => {
    const detail = queryClient.getQueryData<ProjectDetail>([
      PROJECT_QUERY_KEY,
      projectId,
    ]);
    return detail === undefined || detail.droppedCount === 0;
  };

  const saveAll = (sessions: readonly DirtySession[]) =>
    sessions
      .reduce<Promise<unknown>>(
        (previous, session) =>
          previous.then(() =>
            mutateAsync({ ...session, notifiesFailure: true }),
          ),
        Promise.resolve(),
      )
      .then(
        () => true,
        () => false,
      );

  const guard = async (projectIds: readonly string[], proceed: () => void) => {
    const dirty = findDirtySessions(projectIds);
    if (dirty.length === 0) {
      proceed();
      return;
    }
    setState({ kind: "saving" });
    const isSaved =
      dirty.every(({ projectId }) => isReadable(projectId)) &&
      (await saveAll(dirty));
    if (isSaved) {
      setState(IDLE);
      proceed();
      return;
    }
    setState({ kind: "blocked", proceed });
  };

  const cancel = () => setState(IDLE);

  const discard = () => {
    if (state.kind !== "blocked") return;
    state.proceed();
    setState(IDLE);
  };

  return {
    guard,
    isSaving: state.kind === "saving",
    isBlocked: state.kind === "blocked",
    cancel,
    discard,
  };
}
