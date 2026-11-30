import { createContext, useContext } from "react";
import type { GateReason } from "../utils/accountGate";

export type EditorMode =
  | { readonly kind: "cloud"; readonly projectId: string }
  | {
      readonly kind: "guest";
      readonly requestAccount: (reason: GateReason) => void;
    };

export const EditorModeContext = createContext<EditorMode | null>(null);

export function useEditorMode(): EditorMode | null {
  return useContext(EditorModeContext);
}
