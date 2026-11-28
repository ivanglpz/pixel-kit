import type { NodeKind } from "./types";

export const KIND_LABELS: Readonly<Record<NodeKind, string>> = {
  FRAME: "Frame",
  TEXT: "Text",
  IMAGE: "Image",
  ICON: "Icon",
  DRAW: "Draw",
};

export const LAYOUT_LABEL = "Layout";

// Older documents stored the tool name in capitals as the default label.
const LEGACY_LABELS: ReadonlyMap<string, string> = new Map([
  ...Object.entries(KIND_LABELS),
  ["LAYOUT", LAYOUT_LABEL],
]);

export function displayLabel(label: string): string {
  return LEGACY_LABELS.get(label) ?? label;
}
