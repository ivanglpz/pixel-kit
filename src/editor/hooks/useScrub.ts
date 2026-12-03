import {
  useEffect,
  useState,
  type Dispatch,
  type PointerEvent,
  type SetStateAction,
} from "react";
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

type SetSession = Dispatch<SetStateAction<ScrubSession | null>>;

function movedSession(
  session: ScrubSession,
  event: PointerEvent<HTMLElement>,
  { step, min, max }: Pick<UseScrubOptions, "step" | "min" | "max">,
): ScrubSession {
  const raw = clampNumber(
    scrubValue(session.raw, event.clientX - session.lastX, {
      step,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
    }),
    min,
    max,
  );
  return { ...session, raw, lastX: event.clientX };
}

function useCancelOnEscape(isScrubbing: boolean, setSession: SetSession) {
  useEffect(() => {
    if (!isScrubbing) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      event.preventDefault();
      setSession(null);
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isScrubbing, setSession]);
}

function commitScrub(
  event: PointerEvent<HTMLElement>,
  session: ScrubSession,
  { precision, onCommit }: Pick<UseScrubOptions, "precision" | "onCommit">,
) {
  event.currentTarget.releasePointerCapture(event.pointerId);
  const committed = roundTo(session.raw, precision);
  if (committed !== session.origin) onCommit(committed);
}

export function useScrub(options: UseScrubOptions): UseScrub {
  const [session, setSession] = useState<ScrubSession | null>(null);

  const { value, step, precision, min, max, onCommit } = options;

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (value === null || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setSession({ origin: value, raw: value, lastX: event.clientX });
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (session === null) return;
    setSession(movedSession(session, event, { step, min, max }));
  };

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    if (session === null) return;
    setSession(null);
    commitScrub(event, session, { precision, onCommit });
  };

  const handleScrubEnd = () => setSession(null);

  useCancelOnEscape(session !== null, setSession);

  return {
    scrubbedValue: session === null ? null : roundTo(session.raw, precision),
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handleScrubEnd,
      onLostPointerCapture: handleScrubEnd,
    },
  };
}
