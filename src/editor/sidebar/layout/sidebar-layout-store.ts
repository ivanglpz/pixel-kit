import { createLocalStorageCell } from "@/lib/local-storage-cell";
import type { ExternalStore } from "@/lib/store";
import {
  EXPANDED_LAYOUT,
  parseSidebarLayout,
  serializeSidebarLayout,
  toggleBoth,
  toggleSide,
  withSideMode,
  type SidebarLayout,
  type SidebarMode,
  type SidebarSide,
} from "./sidebar-layout";

interface SidebarLayoutStore extends ExternalStore<SidebarLayout> {
  readonly toggle: (side: SidebarSide) => void;
  readonly toggleBoth: () => void;
  readonly setMode: (side: SidebarSide, mode: SidebarMode) => void;
}

interface MemoryFallback {
  readonly layout: SidebarLayout | null;
}

const storage = createLocalStorageCell<SidebarLayout>({
  key: "pixel-kit:sidebar-layout",
  parse: parseSidebarLayout,
  serverSnapshot: EXPANDED_LAYOUT,
  saveError: { kind: "silent" },
});

const memory: { current: MemoryFallback } = { current: { layout: null } };

function getSnapshot(): SidebarLayout {
  return memory.current.layout ?? storage.getSnapshot();
}

function update(next: (layout: SidebarLayout) => SidebarLayout) {
  const layout = next(getSnapshot());
  if (
    memory.current.layout === null &&
    storage.write(serializeSidebarLayout(layout))
  ) {
    return;
  }
  memory.current = { layout };
  storage.notify();
}

export const sidebarLayoutStore: SidebarLayoutStore = {
  subscribe: storage.subscribe,
  getSnapshot,
  getServerSnapshot: storage.getServerSnapshot,
  toggle: (side) => update((layout) => toggleSide(layout, side)),
  toggleBoth: () => update(toggleBoth),
  setMode: (side, mode) => update((layout) => withSideMode(layout, side, mode)),
};
