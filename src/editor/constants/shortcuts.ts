import type { Tool } from "../core/types";
import { TOOL_BUTTONS } from "./tools";

export type ShortcutGroup = "Tools" | "Edit" | "View";

export type ShortcutId =
  | `tool-${Tool}`
  | "delete"
  | "group"
  | "escape"
  | "undo"
  | "redo"
  | "fit";

export const MOD_KEY = "Mod";

export interface EditorShortcut {
  readonly id: ShortcutId;
  readonly group: ShortcutGroup;
  readonly combos: readonly (readonly string[])[];
}

const TOOL_SHORTCUTS: readonly EditorShortcut[] = TOOL_BUTTONS.map(
  (button) => ({
    id: `tool-${button.tool}` as const,
    group: "Tools",
    combos: [[button.shortcut]],
  }),
);

export const EDITOR_SHORTCUTS: readonly EditorShortcut[] = [
  ...TOOL_SHORTCUTS,
  {
    id: "delete",
    group: "Edit",
    combos: [["Delete"], ["Backspace"]],
  },
  {
    id: "group",
    group: "Edit",
    combos: [["Shift", "A"]],
  },
  {
    id: "escape",
    group: "Edit",
    combos: [["Escape"]],
  },
  {
    id: "undo",
    group: "Edit",
    combos: [[MOD_KEY, "Z"]],
  },
  {
    id: "redo",
    group: "Edit",
    combos: [
      [MOD_KEY, "Shift", "Z"],
      [MOD_KEY, "Y"],
    ],
  },
  {
    id: "fit",
    group: "View",
    combos: [["Shift", "1"]],
  },
];
