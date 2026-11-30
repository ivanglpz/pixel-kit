import { useStore } from "@/hooks/useStore";
import { createListeners, type ExternalStore } from "@/lib/store";
import type { Platform } from "@/features/marketing/utils/docs-clips";

const platformStore: ExternalStore<Platform> = {
  subscribe: createListeners({ storageEvents: false }).subscribe,
  getSnapshot: () =>
    /Mac|iPhone|iPad/.test(navigator.userAgent) ? "mac" : "windows",
  getServerSnapshot: () => "mac",
};

export function usePlatform(): Platform {
  return useStore(platformStore);
}
