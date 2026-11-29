import { useSyncExternalStore, type ReactNode } from "react";
import { CoreProvider } from "./CoreProvider";
import { editorSessions } from "./registry";

interface ActiveCoreProviderProps {
  projectId: string | null;
  fallback: ReactNode;
  children: ReactNode;
}

function readActiveCore(projectId: string | null) {
  return projectId === null ? null : editorSessions.get(projectId);
}

export function ActiveCoreProvider({
  projectId,
  fallback,
  children,
}: ActiveCoreProviderProps) {
  const core = useSyncExternalStore(
    editorSessions.subscribe,
    () => readActiveCore(projectId),
    () => readActiveCore(projectId),
  );

  if (core === null) return fallback;
  return <CoreProvider core={core}>{children}</CoreProvider>;
}
