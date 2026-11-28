import { useEffect, type RefObject } from "react";

export function useScrollIntoViewWhen(
  elementRef: RefObject<HTMLElement | null>,
  isActive: boolean,
) {
  useEffect(() => {
    if (!isActive) return;
    elementRef.current?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [elementRef, isActive]);
}
