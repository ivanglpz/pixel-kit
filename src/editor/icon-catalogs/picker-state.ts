import type { CatalogFilter, IconCatalogGroup } from "./types";

export interface IconPickerState {
  readonly text: string;
  readonly filter: CatalogFilter;
  readonly focusedIndex: number | null;
}

export type IconPickerEvent =
  | { readonly kind: "text-changed"; readonly text: string }
  | { readonly kind: "all-selected"; readonly group: IconCatalogGroup }
  | { readonly kind: "catalog-selected"; readonly catalogId: string }
  | { readonly kind: "focus-moved"; readonly index: number | null };

export const INITIAL_ICON_PICKER_STATE: IconPickerState = {
  text: "",
  filter: { kind: "all", group: "icons" },
  focusedIndex: null,
};

export function iconPickerReducer(
  state: IconPickerState,
  event: IconPickerEvent,
): IconPickerState {
  switch (event.kind) {
    case "text-changed":
      return { ...state, text: event.text, focusedIndex: null };
    case "all-selected":
      return {
        ...state,
        filter: { kind: "all", group: event.group },
        focusedIndex: null,
      };
    case "catalog-selected":
      return {
        ...state,
        filter: { kind: "catalog", catalogId: event.catalogId },
        focusedIndex: null,
      };
    case "focus-moved":
      return { ...state, focusedIndex: event.index };
  }
}
