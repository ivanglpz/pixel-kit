import type { ExternalStore } from "@/lib/store";
import { useSyncExternalStore } from "react";

export function useStore<Snapshot>(store: ExternalStore<Snapshot>): Snapshot {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
}
