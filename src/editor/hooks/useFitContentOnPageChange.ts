import { useEffect, useEffectEvent } from "react";
import { selectCurrentPageId } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";

export function useFitContentOnPageChange(fit: () => void) {
  const currentPageId = useCoreSelector("doc", selectCurrentPageId);

  const fitContent = useEffectEvent(fit);

  useEffect(() => {
    if (currentPageId !== null) fitContent();
  }, [currentPageId]);
}
