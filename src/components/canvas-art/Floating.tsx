import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface FloatingProps {
  readonly delay: number;
  readonly duration: number;
  readonly children: ReactNode;
}

export function Floating({ delay, duration, children }: FloatingProps) {
  return (
    <motion.g
      animate={{ y: [0, -7, 0] }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      {children}
    </motion.g>
  );
}
