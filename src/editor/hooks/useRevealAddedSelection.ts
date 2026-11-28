import { useEffect, useEffectEvent, useRef } from "react";
import type { FlatLayer } from "../utils/layer-tree";

const NO_IDS: readonly string[] = [];

export function useRevealAddedSelection(
  selectedIds: readonly string[],
  rows: readonly FlatLayer[],
  scrollToIndex: (index: number) => void,
) {
  const previousSelectionRef = useRef<readonly string[]>(NO_IDS);

  const revealAddedSelection = useEffectEvent(
    (previousIds: readonly string[]) => {
      const addedId = selectedIds.findLast((id) => !previousIds.includes(id));
      const index = rows.findIndex((row) => row.id === addedId);
      if (index !== -1) scrollToIndex(index);
    },
  );

  useEffect(() => {
    const previousIds = previousSelectionRef.current;
    previousSelectionRef.current = selectedIds;
    const frame = requestAnimationFrame(() =>
      revealAddedSelection(previousIds),
    );
    return () => cancelAnimationFrame(frame);
  }, [selectedIds]);
}
