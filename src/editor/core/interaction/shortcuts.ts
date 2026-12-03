import type { Tool } from "../types";

export interface KeyInput {
  readonly key: string;
  readonly code: string;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly isModifier: boolean;
}

export type ShortcutAction =
  | { readonly kind: "setTool"; readonly tool: Tool }
  | { readonly kind: "delete" }
  | { readonly kind: "group" }
  | { readonly kind: "fit" }
  | { readonly kind: "escape" }
  | { readonly kind: "undo" }
  | { readonly kind: "redo" };

interface ShortcutContext {
  readonly hasSelection: boolean;
  readonly isReadOnly: boolean;
}

const TOOL_KEYS: Readonly<Record<string, Tool>> = {
  q: "MOVE",
  w: "FRAME",
  e: "IMAGE",
  r: "TEXT",
  a: "ICON",
  s: "DRAW",
};

const DELETE_KEYS = ["Delete", "Backspace"];

function resolveToolShortcut(input: KeyInput): ShortcutAction | null {
  const key = input.key.toLowerCase();
  const isPlainKey = !input.shiftKey && !input.altKey;
  const tool =
    isPlainKey && Object.hasOwn(TOOL_KEYS, key) ? TOOL_KEYS[key] : undefined;
  return tool === undefined ? null : { kind: "setTool", tool };
}

function resolveSelectionShortcut(
  input: KeyInput,
  hasSelection: boolean,
): ShortcutAction | null {
  if (!hasSelection) return null;
  if (DELETE_KEYS.includes(input.key)) return { kind: "delete" };
  if (input.shiftKey && input.key.toLowerCase() === "a") {
    return { kind: "group" };
  }
  return null;
}

function isSelectionKey(input: KeyInput): boolean {
  return (
    DELETE_KEYS.includes(input.key) ||
    (input.shiftKey && input.key.toLowerCase() === "a")
  );
}

function resolveEditShortcut(
  input: KeyInput,
  hasSelection: boolean,
): ShortcutAction | null {
  if (input.key === "Escape") return { kind: "escape" };
  if (isSelectionKey(input)) {
    return resolveSelectionShortcut(input, hasSelection);
  }
  return resolveToolShortcut(input);
}

function resolveHistoryShortcut(
  input: KeyInput,
  context: ShortcutContext,
): ShortcutAction | null {
  if (context.isReadOnly || input.altKey) return null;
  const key = input.key.toLowerCase();
  if (key === "z") return { kind: input.shiftKey ? "redo" : "undo" };
  if (key === "y" && !input.shiftKey) return { kind: "redo" };
  return null;
}

export function resolveShortcut(
  input: KeyInput,
  context: ShortcutContext,
): ShortcutAction | null {
  if (input.isModifier) return resolveHistoryShortcut(input, context);
  if (input.shiftKey && input.code === "Digit1") return { kind: "fit" };
  if (context.isReadOnly) return null;
  return resolveEditShortcut(input, context.hasSelection);
}
