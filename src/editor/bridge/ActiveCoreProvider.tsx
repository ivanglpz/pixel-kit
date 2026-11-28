import type { ReactNode } from "react";
import { CoreProvider } from "./CoreProvider";
import { editorSessions } from "./registry";
import { useActiveProjectId } from "./useActiveProjectId";

interface ActiveCoreProviderProps {
  fallback: ReactNode;
  children: ReactNode;
}

export function ActiveCoreProvider({
  fallback,
  children,
}: ActiveCoreProviderProps) {
  const activeId = useActiveProjectId();

  const core = activeId === null ? null : editorSessions.get(activeId);

  if (core === null) return fallback;
  return <CoreProvider core={core}>{children}</CoreProvider>;
}
