import { useSyncExternalStore } from "react";
import { editorSessions } from "./registry";

function subscribeToDoc(projectId: string, listener: () => void) {
  const core = editorSessions.get(projectId);
  return core === null ? () => {} : core.subscribe("doc", listener);
}

export function useHasUnsavedChanges(projectId: string): boolean {
  const subscribe = (listener: () => void) => {
    const docSubscription = {
      unsubscribe: subscribeToDoc(projectId, listener),
    };
    const unsubscribeSessions = editorSessions.subscribe(() => {
      docSubscription.unsubscribe();
      docSubscription.unsubscribe = subscribeToDoc(projectId, listener);
      listener();
    });
    return () => {
      unsubscribeSessions();
      docSubscription.unsubscribe();
    };
  };

  const getSnapshot = () =>
    editorSessions.get(projectId)?.hasUnsavedChanges() ?? false;

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
