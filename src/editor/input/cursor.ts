import type { EditorSnapshot } from "../core/session";

const CURSOR_DEFAULT = "";
const CURSOR_CROSSHAIR = "custom-cursor-crosshair";
const CURSOR_DUPLICATE = "custom-cursor-arrow-duplicate";

export function selectCursorClass(snapshot: EditorSnapshot): string {
  const { interaction, tool } = snapshot;
  if (interaction.kind === "drag" && interaction.isCopy) {
    return CURSOR_DUPLICATE;
  }
  return tool === "MOVE" ? CURSOR_DEFAULT : CURSOR_CROSSHAIR;
}
