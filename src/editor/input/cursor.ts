import type { EditorSnapshot } from "../core/session";
import type { TransformHandle } from "../core/interaction/types";

const CURSOR_DEFAULT = "";
const CURSOR_CROSSHAIR = "custom-cursor-crosshair";
const CURSOR_DUPLICATE = "custom-cursor-arrow-duplicate";
const CURSOR_ROTATE = "cursor-grabbing";

const RESIZE_CURSORS: Readonly<Record<TransformHandle, string>> = {
  n: "cursor-ns-resize",
  s: "cursor-ns-resize",
  e: "cursor-ew-resize",
  w: "cursor-ew-resize",
  ne: "cursor-nesw-resize",
  sw: "cursor-nesw-resize",
  nw: "cursor-nwse-resize",
  se: "cursor-nwse-resize",
  rotate: CURSOR_ROTATE,
};

export function selectCursorClass(snapshot: EditorSnapshot): string {
  const { interaction, tool } = snapshot;
  if (interaction.kind === "transform") {
    return RESIZE_CURSORS[interaction.handle];
  }
  if (interaction.kind === "drag" && interaction.isCopy) {
    return CURSOR_DUPLICATE;
  }
  return tool === "MOVE" ? CURSOR_DEFAULT : CURSOR_CROSSHAIR;
}
