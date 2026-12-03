import { useSyncExternalStore } from "react";
import { editorSessions } from "./registry";

function subscribeToDoc(projectId: string, listener: () => void) {
  const core = editorSessions.get(projectId);
  return core === null ? () => {} : core.subscribe("doc", listener);
}

export function useHasUnsavedChanges(projectId: string): boolean {
  const subscribe = (listener: () => void) => {
    const docSubscription: { current: () => void } = {
      current: subscribeToDoc(projectId, listener),
    };
    const unsubscribeSessions = editorSessions.subscribe(() => {
      docSubscription.current();
      docSubscription.current = subscribeToDoc(projectId, listener);
      listener();
    });
    return () => {
      unsubscribeSessions();
      docSubscription.current();
    };
  };

  const getSnapshot = () =>
    editorSessions.get(projectId)?.hasUnsavedChanges() ?? false;

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
