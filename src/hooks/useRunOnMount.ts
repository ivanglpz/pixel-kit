import { useEffect, useEffectEvent } from "react";

export function useRunOnMount(run: () => void) {
  const runOnce = useEffectEvent(run);

  useEffect(() => {
    runOnce();
  }, []);
}
