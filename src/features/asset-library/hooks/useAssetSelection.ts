import {
  EMPTY_ASSET_SELECTION,
  assetSelectionReducer,
  keepVisibleSelection,
} from "@/features/assets";
import { useReducer } from "react";

export function useAssetSelection(visibleIds: readonly string[]) {
  const [selection, dispatch] = useReducer(
    assetSelectionReducer,
    EMPTY_ASSET_SELECTION,
  );

  const selectedIds = keepVisibleSelection(selection.ids, visibleIds);

  const toggle = (id: string) => dispatch({ kind: "toggle", id });
  const selectRange = (id: string) =>
    dispatch({ kind: "select-range", id, orderedIds: visibleIds });
  const selectAll = () => dispatch({ kind: "select-all", ids: visibleIds });
  const replace = (ids: readonly string[]) =>
    dispatch({ kind: "replace", ids });
  const clear = () => dispatch({ kind: "clear" });

  return { selectedIds, toggle, selectRange, selectAll, replace, clear };
}
