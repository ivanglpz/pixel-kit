import { getCurrentPage } from "../core/document";
import type { EditorSnapshot } from "../core/session";
import { useCore } from "./CoreContext";
import { useCoreSelector } from "./useCoreSelector";

function selectPageVariableModeId(snapshot: EditorSnapshot): string | null {
  return getCurrentPage(snapshot.doc)?.variableModeId ?? null;
}

export function usePageVariableMode() {
  const core = useCore();

  const modeId = useCoreSelector("doc", selectPageVariableModeId);

  const setModeId = (nextModeId: string | null) => {
    const pageId = core.getSnapshot().doc.currentPageId;
    if (pageId === null) return;
    core.dispatch({ kind: "setPageVariableMode", pageId, modeId: nextModeId });
  };

  return { modeId, setModeId };
}
