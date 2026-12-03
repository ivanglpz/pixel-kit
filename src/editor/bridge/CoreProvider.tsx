import type { ReactNode } from "react";
import type { EditorCore } from "../core/session";
import { CoreContext } from "./CoreContext";

interface CoreProviderProps {
  readonly core: EditorCore;
  readonly children: ReactNode;
}

export function CoreProvider({ core, children }: CoreProviderProps) {
  return <CoreContext value={core}>{children}</CoreContext>;
}
