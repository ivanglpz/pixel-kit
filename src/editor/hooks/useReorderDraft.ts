import { useState } from "react";
import { findMovedItem, type MovedItem } from "../utils/reorder";

interface ReorderDraft {
  orderedIds: readonly string[];
  handleReorder: (nextIds: readonly string[]) => void;
  handleDragEnd: () => void;
}

export function useReorderDraft(
  ids: readonly string[],
  onMove: (moved: MovedItem) => void,
): ReorderDraft {
  const [draft, setDraft] = useState<readonly string[] | null>(null);

  const handleDragEnd = () => {
    if (draft === null) return;
    setDraft(null);
    const moved = findMovedItem(ids, draft);
    if (moved !== null) onMove(moved);
  };

  return { orderedIds: draft ?? ids, handleReorder: setDraft, handleDragEnd };
}
