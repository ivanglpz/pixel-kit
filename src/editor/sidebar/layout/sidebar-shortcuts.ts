import { isIgnoredShortcutTarget } from "./shortcut-target";
import { resolveSidebarShortcut, type SidebarShortcut } from "./sidebar-layout";

interface ShortcutEvent {
  readonly target: unknown;
  readonly code: string;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
  readonly isComposing: boolean;
  readonly preventDefault: () => void;
}

interface ShortcutWindow {
  readonly addEventListener: (
    type: "keydown",
    listener: (event: ShortcutEvent) => void,
  ) => void;
  readonly removeEventListener: (
    type: "keydown",
    listener: (event: ShortcutEvent) => void,
  ) => void;
}

export function bindSidebarShortcuts(
  host: ShortcutWindow,
  run: (shortcut: SidebarShortcut) => void,
): () => void {
  const listener = (event: ShortcutEvent) => {
    if (isIgnoredShortcutTarget(event.target) || event.isComposing) return;
    const shortcut = resolveSidebarShortcut({
      code: event.code,
      isModifier: event.metaKey || event.ctrlKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
    });
    if (shortcut === null) return;
    event.preventDefault();
    run(shortcut);
  };
  host.addEventListener("keydown", listener);
  return () => host.removeEventListener("keydown", listener);
}
