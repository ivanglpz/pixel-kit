import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface CollaboratorCursorProps {
  readonly name: string;
  readonly fillClassName: string;
  readonly path: {
    readonly x: readonly number[];
    readonly y: readonly number[];
  };
  readonly duration: number;
  readonly className?: string;
}

export const CURSOR_ARROW =
  "M0 0 L0 19 L5.2 14.2 L8.6 22 L12 20.5 L8.7 12.9 L15.5 12.9 Z";

function CursorPill({
  name,
  fillClassName,
}: Pick<CollaboratorCursorProps, "name" | "fillClassName">) {
  const pillWidth = 18 + name.length * 7.5;

  return (
    <>
      <rect
        x={14}
        y={20}
        width={pillWidth}
        height={22}
        rx={11}
        className={fillClassName}
      />
      <text
        x={14 + pillWidth / 2}
        y={35}
        textAnchor="middle"
        fontSize={12}
        fontWeight={600}
        className="fill-white"
      >
        {name}
      </text>
    </>
  );
}

export function CollaboratorCursor({
  name,
  fillClassName,
  path,
  duration,
  className,
}: CollaboratorCursorProps) {
  const [startX] = path.x;
  const [startY] = path.y;

  return (
    <motion.g
      className={className}
      initial={
        startX === undefined || startY === undefined
          ? false
          : { x: startX, y: startY }
      }
      animate={{ x: [...path.x], y: [...path.y] }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    >
      <path
        d={CURSOR_ARROW}
        className={cn(fillClassName, "stroke-white")}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <CursorPill name={name} fillClassName={fillClassName} />
    </motion.g>
  );
}
