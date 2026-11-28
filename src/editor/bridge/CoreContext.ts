import { createContext, useContext } from "react";
import type { EditorCore } from "../core/session";

export const CoreContext = createContext<EditorCore | null>(null);

export function useCore(): EditorCore {
  const core = useContext(CoreContext);
  if (core === null) {
    throw new Error("useCore must be used inside a CoreProvider");
  }
  return core;
}
