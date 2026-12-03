import { useEffect, useEffectEvent, useState, type PointerEvent } from "react";
import { clampNumber, roundTo } from "../utils/format-number";
import { scrubValue } from "../utils/scrub";

interface ScrubSession {
  readonly origin: number;
  readonly raw: number;
  readonly lastX: number;
}

interface UseScrubOptions {
  readonly value: number | null;
  readonly step: number;
  readonly precision: number;
  readonly min: number | null;
  readonly max: number | null;
  readonly onCommit: (value: number) => void;
}

interface ScrubHandlers {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: () => void;
  readonly onLostPointerCapture: () => void;
}

interface UseScrub {
  readonly scrubbedValue: number | null;
  readonly handlers: ScrubHandlers;
}

function scrubbedRaw(
  session: ScrubSession,
  event: PointerEvent<HTMLElement>,
  options: UseScrubOptions,
): number {
  return clampNumber(
    scrubValue(session.raw, event.clientX - session.lastX, {
      step: options.step,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
    }),
    options.min,
    options.max,
  );
}

function useEscapeCancel(isActive: boolean, onCancel: () => void) {
  const cancel = useEffectEvent(onCancel);

  useEffect(() => {
    if (!isActive) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      event.preventDefault();
      cancel();
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isActive]);
}

export function useScrub(options: UseScrubOptions): UseScrub {
  const [session, setSession] = useState<ScrubSession | null>(null);

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (options.value === null || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setSession({
      origin: options.value,
      raw: options.value,
      lastX: event.clientX,
    });
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (session === null) return;
    const raw = scrubbedRaw(session, event, options);
    setSession({ ...session, raw, lastX: event.clientX });
  };

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    if (session === null) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    setSession(null);
    const committed = roundTo(session.raw, options.precision);
    if (committed !== session.origin) options.onCommit(committed);
  };

  const handleScrubEnd = () => setSession(null);

  useEscapeCancel(session !== null, handleScrubEnd);

  return {
    scrubbedValue:
      session === null ? null : roundTo(session.raw, options.precision),
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handleScrubEnd,
      onLostPointerCapture: handleScrubEnd,
    },
  };
}
