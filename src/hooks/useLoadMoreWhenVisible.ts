import { useEffect, useEffectEvent, type RefObject } from "react";

export function useLoadMoreWhenVisible(
  targetRef: RefObject<HTMLElement | null>,
  isEnabled: boolean,
  onVisible: () => unknown,
) {
  const handleVisible = useEffectEvent(() => onVisible());

  useEffect(() => {
    const target = targetRef.current;
    if (!isEnabled || target === null) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) handleVisible();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetRef, isEnabled]);
}
