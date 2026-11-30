import type { ShortcutId } from "@/editor/ui";
import type { Route } from "next";

export const CLIPS_PATH: Route = "/docs/clips";

export type ClipInput = "click" | "drag" | "scroll" | "middleDrag" | "dropFile";

export type ClipKey = "Mod" | "Shift" | "Alt" | "C" | "V" | ClipInput;

export type GestureId =
  | "createFrame"
  | "placeText"
  | "pasteImage"
  | "dropImage"
  | "drawPath"
  | "select"
  | "addToSelection"
  | "boxSelect"
  | "move"
  | "keepRatio"
  | "fromCenter"
  | "snapRotation"
  | "duplicateDrag"
  | "copy"
  | "paste"
  | "zoom"
  | "pan"
  | "panMiddle";

export type ClipShortcut =
  | { readonly kind: "editor"; readonly id: ShortcutId }
  | {
      readonly kind: "gesture";
      readonly id: GestureId;
      readonly combo: readonly ClipKey[];
    };

export const CLIP_GROUPS = [
  "create",
  "edit",
  "view",
  "variables",
  "share",
] as const;

export type ClipGroup = (typeof CLIP_GROUPS)[number];

export type ClipId =
  | "frame"
  | "text"
  | "image"
  | "icon"
  | "draw"
  | "select"
  | "transform"
  | "group"
  | "duplicate"
  | "undo"
  | "tools"
  | "zoom-pan"
  | "variables-create"
  | "variables-use"
  | "variables-combine"
  | "export"
  | "share"
  | "remix"
  | "mcp-token";

export interface Clip {
  readonly id: ClipId;
  readonly group: ClipGroup | "mcp";
  readonly shortcuts: readonly ClipShortcut[];
}

const editor = (id: ShortcutId): ClipShortcut => ({ kind: "editor", id });

const gesture = (id: GestureId, combo: readonly ClipKey[]): ClipShortcut => ({
  kind: "gesture",
  id,
  combo,
});

export const CLIPS: readonly Clip[] = [
  {
    id: "frame",
    group: "create",
    shortcuts: [editor("tool-FRAME"), gesture("createFrame", ["drag"])],
  },
  {
    id: "text",
    group: "create",
    shortcuts: [editor("tool-TEXT"), gesture("placeText", ["click"])],
  },
  {
    id: "image",
    group: "create",
    shortcuts: [
      editor("tool-IMAGE"),
      gesture("pasteImage", ["Mod", "V"]),
      gesture("dropImage", ["dropFile"]),
    ],
  },
  { id: "icon", group: "create", shortcuts: [editor("tool-ICON")] },
  {
    id: "draw",
    group: "create",
    shortcuts: [editor("tool-DRAW"), gesture("drawPath", ["drag"])],
  },
  {
    id: "select",
    group: "edit",
    shortcuts: [
      gesture("select", ["click"]),
      gesture("addToSelection", ["Shift", "click"]),
      gesture("boxSelect", ["drag"]),
      editor("escape"),
    ],
  },
  {
    id: "transform",
    group: "edit",
    shortcuts: [
      gesture("move", ["drag"]),
      gesture("keepRatio", ["Shift", "drag"]),
      gesture("fromCenter", ["Alt", "drag"]),
      gesture("snapRotation", ["Shift", "drag"]),
    ],
  },
  { id: "group", group: "edit", shortcuts: [editor("group")] },
  {
    id: "duplicate",
    group: "edit",
    shortcuts: [
      gesture("duplicateDrag", ["Alt", "drag"]),
      gesture("copy", ["Mod", "C"]),
      gesture("paste", ["Mod", "V"]),
      editor("delete"),
    ],
  },
  {
    id: "undo",
    group: "edit",
    shortcuts: [editor("undo"), editor("redo")],
  },
  {
    id: "tools",
    group: "view",
    shortcuts: [
      editor("tool-MOVE"),
      editor("tool-FRAME"),
      editor("tool-IMAGE"),
      editor("tool-TEXT"),
      editor("tool-ICON"),
      editor("tool-DRAW"),
    ],
  },
  {
    id: "zoom-pan",
    group: "view",
    shortcuts: [
      gesture("zoom", ["Mod", "scroll"]),
      gesture("pan", ["scroll"]),
      gesture("panMiddle", ["middleDrag"]),
      editor("fit"),
    ],
  },
  { id: "variables-create", group: "variables", shortcuts: [] },
  { id: "variables-use", group: "variables", shortcuts: [] },
  { id: "variables-combine", group: "variables", shortcuts: [] },
  { id: "export", group: "share", shortcuts: [] },
  { id: "share", group: "share", shortcuts: [] },
  { id: "remix", group: "share", shortcuts: [] },
  { id: "mcp-token", group: "mcp", shortcuts: [] },
];

export function clipsInGroup(group: Clip["group"]): readonly Clip[] {
  return CLIPS.filter((clip) => clip.group === group);
}

export type Platform = "mac" | "windows";

const CLIP_INPUTS: readonly string[] = [
  "click",
  "drag",
  "scroll",
  "middleDrag",
  "dropFile",
] satisfies readonly ClipInput[];

const PLATFORM_KEYS: Readonly<
  Record<Platform, Readonly<Record<string, string>>>
> = {
  mac: {
    Mod: "⌘",
    Shift: "⇧",
    Alt: "⌥",
    Escape: "Esc",
    Backspace: "⌫",
    Delete: "⌦",
  },
  windows: {
    Mod: "Ctrl",
    Shift: "Shift",
    Alt: "Alt",
    Escape: "Esc",
    Backspace: "Backspace",
    Delete: "Delete",
  },
};

export type KeyLabel =
  | { readonly kind: "key"; readonly text: string }
  | { readonly kind: "input"; readonly input: ClipInput };

function isClipInput(key: string): key is ClipInput {
  return CLIP_INPUTS.includes(key);
}

export function keyLabel(key: string, platform: Platform): KeyLabel {
  if (isClipInput(key)) return { kind: "input", input: key };
  return { kind: "key", text: PLATFORM_KEYS[platform][key] ?? key };
}

function comboText(combo: readonly string[], platform: Platform): string {
  return combo
    .map((key) => {
      const label = keyLabel(key, platform);
      return label.kind === "key" ? label.text : label.input;
    })
    .join("+");
}

export function differsByPlatform(
  combos: readonly (readonly string[])[],
): boolean {
  return combos.some(
    (combo) => comboText(combo, "mac") !== comboText(combo, "windows"),
  );
}
