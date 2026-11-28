import { useSyncExternalStore } from "react";
import { editorSessions } from "./registry";

function subscribeToDoc(projectId: string, listener: () => void) {
  const core = editorSessions.get(projectId);
  return core === null ? () => {} : core.subscribe("doc", listener);
}

export function useHasUnsavedChanges(projectId: string): boolean {
  const subscribe = (listener: () => void) => {
    // Punto mutable de la suscripción: se re-engancha al core cuando cambian las sesiones.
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
