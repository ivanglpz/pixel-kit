import { useTypedText } from "@/features/marketing/hooks/useTypedText";

interface HeroTypedTextProps {
  readonly text: string;
  readonly startDelayMs: number;
  readonly animated: boolean;
}

export function HeroTypedText({
  text,
  startDelayMs,
  animated,
}: HeroTypedTextProps) {
  const { typed, rest, isTyping } = useTypedText(text, startDelayMs, animated);

  return (
    <>
      <span>{typed}</span>
      {isTyping && (
        <span className="ml-px inline-block h-[0.9em] w-px animate-pulse bg-current align-middle" />
      )}
      <span className="invisible">{rest}</span>
    </>
  );
}
