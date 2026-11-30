import { useStore } from "@/hooks/useStore";
import type { ExternalStore, Listener } from "@/lib/store";

const QUERY = "(prefers-reduced-motion: reduce)";

const reducedMotionStore: ExternalStore<boolean> = {
  subscribe: (listener: Listener) => {
    const query = window.matchMedia(QUERY);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  },
  getSnapshot: () => window.matchMedia(QUERY).matches,
  getServerSnapshot: () => false,
};

export function usePrefersReducedMotion(): boolean {
  return useStore(reducedMotionStore);
}
