import { motion } from "framer-motion";
import { MousePointer2 } from "lucide-react";

interface HeroCursorProps {
  readonly active: boolean;
}

const CURSOR_SPRING = {
  type: "spring",
  stiffness: 120,
  damping: 18,
  mass: 0.9,
} as const;

export function HeroCursor({ active }: HeroCursorProps) {
  if (!active) return null;

  return (
    <motion.span
      layoutId="hero-cursor"
      transition={CURSOR_SPRING}
      className="pointer-events-none absolute -right-2 -bottom-3 z-20 text-brand drop-shadow-md"
    >
      <MousePointer2 className="size-4 fill-brand stroke-white" />
    </motion.span>
  );
}
