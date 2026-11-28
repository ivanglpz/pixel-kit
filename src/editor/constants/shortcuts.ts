import { TOOL_BUTTONS } from "./tools";

export type ShortcutGroup = "Tools" | "Edit" | "View";

export const MOD_KEY = "Mod";

export interface EditorShortcut {
  readonly id: string;
  readonly label: string;
  readonly group: ShortcutGroup;
  readonly combos: readonly (readonly string[])[];
}

const TOOL_SHORTCUTS: readonly EditorShortcut[] = TOOL_BUTTONS.map(
  (button) => ({
    id: `tool-${button.tool}`,
    label: button.label,
    group: "Tools",
    combos: [[button.shortcut]],
  }),
);

export const EDITOR_SHORTCUTS: readonly EditorShortcut[] = [
  ...TOOL_SHORTCUTS,
  {
    id: "delete",
    label: "Delete selection",
    group: "Edit",
    combos: [["Delete"], ["Backspace"]],
  },
  {
    id: "group",
    label: "Group selection",
    group: "Edit",
    combos: [["Shift", "A"]],
  },
  {
    id: "escape",
    label: "Clear selection",
    group: "Edit",
    combos: [["Escape"]],
  },
  {
    id: "undo",
    label: "Undo",
    group: "Edit",
    combos: [[MOD_KEY, "Z"]],
  },
  {
    id: "redo",
    label: "Redo",
    group: "Edit",
    combos: [
      [MOD_KEY, "Shift", "Z"],
      [MOD_KEY, "Y"],
    ],
  },
  {
    id: "fit",
    label: "Fit canvas to screen",
    group: "View",
    combos: [["Shift", "1"]],
  },
];
