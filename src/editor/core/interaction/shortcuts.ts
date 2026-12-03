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

function resolveEditShortcut(
  input: KeyInput,
  hasSelection: boolean,
): ShortcutAction | null {
  const key = input.key.toLowerCase();
  if (input.key === "Escape") return { kind: "escape" };
  if (DELETE_KEYS.includes(input.key)) {
    return hasSelection ? { kind: "delete" } : null;
  }
  if (input.shiftKey && key === "a") {
    return hasSelection ? { kind: "group" } : null;
  }
  const tool = resolveToolKey(input, key);
  return tool === undefined ? null : { kind: "setTool", tool };
}

function resolveToolKey(input: KeyInput, key: string): Tool | undefined {
  const isPlainKey = !input.shiftKey && !input.altKey;
  return isPlainKey && Object.hasOwn(TOOL_KEYS, key)
    ? TOOL_KEYS[key]
    : undefined;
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
