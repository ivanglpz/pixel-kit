import { useEffect, useEffectEvent } from "react";

export function useWindowKeyDown(onKeyDown: (event: KeyboardEvent) => void) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) =>
    onKeyDown(event),
  );

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
