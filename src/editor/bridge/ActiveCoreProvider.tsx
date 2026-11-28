import { useSyncExternalStore, type ReactNode } from "react";
import { CoreProvider } from "./CoreProvider";
import { editorSessions } from "./registry";

interface ActiveCoreProviderProps {
  projectId: string | null;
  fallback: ReactNode;
  children: ReactNode;
}

export function ActiveCoreProvider({
  projectId,
  fallback,
  children,
}: ActiveCoreProviderProps) {
  const getCore = () =>
    projectId === null ? null : editorSessions.get(projectId);

  const core = useSyncExternalStore(editorSessions.subscribe, getCore, getCore);

  if (core === null) return fallback;
  return <CoreProvider core={core}>{children}</CoreProvider>;
}
