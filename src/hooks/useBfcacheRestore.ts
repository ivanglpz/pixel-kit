import { useEffect, useEffectEvent } from "react";

export function useBfcacheRestore(onRestore: () => void) {
  const handleRestore = useEffectEvent(onRestore);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) handleRestore();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);
}
