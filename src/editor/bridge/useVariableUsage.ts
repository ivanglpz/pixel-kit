import type { EditorSnapshot } from "../core/session";
import { countVariableUsage } from "../core/variables/usage";
import { useCoreSelector } from "./useCoreSelector";

export function useVariableUsageCount(variableId: string | null): number {
  return useCoreSelector("doc", (snapshot: EditorSnapshot) =>
    variableId === null ? 0 : countVariableUsage(snapshot.doc, variableId),
  );
}
