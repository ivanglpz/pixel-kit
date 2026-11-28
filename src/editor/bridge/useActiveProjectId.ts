import { useSyncExternalStore } from "react";
import { editorSessions } from "./registry";

export function useActiveProjectId(): string | null {
  const { activeId } = useSyncExternalStore(
    editorSessions.subscribe,
    editorSessions.getSnapshot,
    editorSessions.getSnapshot,
  );
  return activeId;
}
