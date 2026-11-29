import { useEffect, useEffectEvent } from "react";
import { buildVariableIndex } from "../core/variables/resolve";
import type { VariableCollection } from "../core/variables/types";
import { useCore } from "./CoreContext";

export function useSyncVariables(
  collections: readonly VariableCollection[] | undefined,
  canEdit: boolean | null,
) {
  const core = useCore();

  const isReady = collections !== undefined && canEdit !== null;

  const pushToCore = useEffectEvent(() => {
    if (collections === undefined || canEdit === null) return;
    const wasSaved = !core.hasUnsavedChanges();
    core.setVariables(buildVariableIndex(collections));
    if (!canEdit && wasSaved) core.markSaved();
  });

  useEffect(() => {
    if (isReady) pushToCore();
  }, [core, collections, isReady]);
}
