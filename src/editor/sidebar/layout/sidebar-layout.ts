export type SidebarSide = "left" | "right";

export type SidebarMode = "expanded" | "compact";

export interface SidebarLayout {
  readonly left: SidebarMode;
  readonly right: SidebarMode;
}

export type SidebarShortcut =
  | { readonly kind: "toggle"; readonly side: SidebarSide }
  | { readonly kind: "toggle-both" };

export interface SidebarShortcutInput {
  readonly code: string;
  readonly isModifier: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
}

export const EXPANDED_LAYOUT: SidebarLayout = {
  left: "expanded",
  right: "expanded",
};

const GRID_COLUMNS: Record<SidebarMode, Record<SidebarMode, string>> = {
  expanded: {
    expanded: "grid-cols-[240px_40px_minmax(0,1fr)_256px]",
    compact: "grid-cols-[240px_40px_minmax(0,1fr)_48px]",
  },
  compact: {
    expanded: "grid-cols-[48px_40px_minmax(0,1fr)_256px]",
    compact: "grid-cols-[48px_40px_minmax(0,1fr)_48px]",
  },
};

function readMode(value: unknown): SidebarMode {
  return value === "compact" ? "compact" : "expanded";
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

export function parseSidebarLayout(raw: string | null): SidebarLayout {
  if (raw === null) return EXPANDED_LAYOUT;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return EXPANDED_LAYOUT;
    return { left: readMode(parsed.left), right: readMode(parsed.right) };
  } catch {
    return EXPANDED_LAYOUT;
  }
}

export function serializeSidebarLayout(layout: SidebarLayout): string {
  return JSON.stringify(layout);
}

export function flipMode(mode: SidebarMode): SidebarMode {
  return mode === "expanded" ? "compact" : "expanded";
}

export function withSideMode(
  layout: SidebarLayout,
  side: SidebarSide,
  mode: SidebarMode,
): SidebarLayout {
  return { ...layout, [side]: mode };
}

export function toggleSide(
  layout: SidebarLayout,
  side: SidebarSide,
): SidebarLayout {
  return withSideMode(layout, side, flipMode(layout[side]));
}

export function hasExpandedSide(layout: SidebarLayout): boolean {
  return layout.left === "expanded" || layout.right === "expanded";
}

export function toggleBoth(layout: SidebarLayout): SidebarLayout {
  const mode: SidebarMode = hasExpandedSide(layout) ? "compact" : "expanded";
  return { left: mode, right: mode };
}

export function applyShortcut(
  layout: SidebarLayout,
  shortcut: SidebarShortcut,
): SidebarLayout {
  if (shortcut.kind === "toggle-both") return toggleBoth(layout);
  return toggleSide(layout, shortcut.side);
}

export function resolveSidebarShortcut(
  input: SidebarShortcutInput,
): SidebarShortcut | null {
  if (!input.isModifier || input.shiftKey) return null;
  if (!input.altKey) {
    return input.code === "Backslash" ? { kind: "toggle-both" } : null;
  }
  if (input.code === "Digit1") return { kind: "toggle", side: "left" };
  if (input.code === "Digit2") return { kind: "toggle", side: "right" };
  return null;
}

export function resolveGridColumns(layout: SidebarLayout): string {
  return GRID_COLUMNS[layout.left][layout.right];
}
