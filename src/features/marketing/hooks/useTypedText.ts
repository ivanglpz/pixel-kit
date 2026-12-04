import {
  TYPE_INTERVAL_MS,
  typedSlice,
} from "@/features/marketing/utils/hero-script";
import { useEffect, useState } from "react";

interface TypedText {
  readonly typed: string;
  readonly rest: string;
  readonly isTyping: boolean;
}

export function typingStart(startDelayMs: number): number {
  return -Math.ceil(startDelayMs / TYPE_INTERVAL_MS);
}

export function typingView(
  text: string,
  count: number,
  animated: boolean,
): TypedText {
  const [typed, rest] = typedSlice(text, animated ? count : text.length);
  return {
    typed,
    rest,
    isTyping: animated && count > 0 && count < text.length,
  };
}

export function useTypedText(
  text: string,
  startDelayMs: number,
  animated: boolean,
): TypedText {
  const [count, setCount] = useState(typingStart(startDelayMs));
  const isDone = !animated || count >= text.length;
  const view = typingView(text, count, animated);

  useEffect(() => {
    if (isDone) return;
    const interval = setInterval(
      () => setCount((current) => Math.min(current + 1, text.length)),
      TYPE_INTERVAL_MS,
    );
    return () => clearInterval(interval);
  }, [isDone, text.length]);

  return view;
}
