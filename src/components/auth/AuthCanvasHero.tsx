import { cn } from "@/lib/utils";
import {
  Circle,
  MousePointer2,
  PenTool,
  Square,
  Type,
  type LucideIcon,
} from "lucide-react";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

export type AuthVariant = "login" | "signup";

interface AuthCanvasHeroProps {
  readonly variant: AuthVariant;
}

interface CollaboratorCursorProps {
  readonly name: string;
  readonly fillClassName: string;
  readonly path: { readonly x: number[]; readonly y: number[] };
  readonly duration: number;
  readonly className?: string;
}

interface FloatingProps {
  readonly delay: number;
  readonly duration: number;
  readonly children: ReactNode;
}

const CAPTIONS = {
  login: {
    title: "Pick up where you left off.",
    body: "Your frames, layers and pages are right where you left them.",
  },
  signup: {
    title: "Design together, pixel by pixel.",
    body: "Frames, shapes and layers in a canvas that runs in your browser.",
  },
} as const satisfies Record<AuthVariant, { title: string; body: string }>;

const TOOLS: readonly { readonly name: string; readonly Icon: LucideIcon }[] = [
  { name: "move", Icon: MousePointer2 },
  { name: "frame", Icon: Square },
  { name: "ellipse", Icon: Circle },
  { name: "text", Icon: Type },
  { name: "pen", Icon: PenTool },
];

const SELECTION = { x: 392, y: 300, width: 240, height: 160 } as const;
const HANDLE_SIZE = 9;
const CURSOR_ARROW =
  "M0 0 L0 19 L5.2 14.2 L8.6 22 L12 20.5 L8.7 12.9 L15.5 12.9 Z";

const SELECTION_CORNERS = [
  [SELECTION.x, SELECTION.y],
  [SELECTION.x + SELECTION.width, SELECTION.y],
  [SELECTION.x, SELECTION.y + SELECTION.height],
  [SELECTION.x + SELECTION.width, SELECTION.y + SELECTION.height],
] as const;

function Floating({ delay, duration, children }: FloatingProps) {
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

function CollaboratorCursor({
  name,
  fillClassName,
  path,
  duration,
  className,
}: CollaboratorCursorProps) {
  const pillWidth = 18 + name.length * 7.5;

  return (
    <motion.g
      className={className}
      initial={{ x: path.x[0], y: path.y[0] }}
      animate={{ x: path.x, y: path.y }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    >
      <path
        d={CURSOR_ARROW}
        className={cn(fillClassName, "stroke-white")}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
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
    </motion.g>
  );
}

function FakeToolbar() {
  return (
    <div className="absolute top-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-card/85 p-1 shadow-sm backdrop-blur max-lg:hidden">
      {TOOLS.map(({ name, Icon }, index) => (
        <span
          key={name}
          className={cn(
            "flex size-8 items-center justify-center rounded-full text-muted-foreground",
            index === 0 && "bg-brand text-on-brand",
          )}
        >
          <Icon className="size-4" />
        </span>
      ))}
    </div>
  );
}

function CanvasScene() {
  return (
    <svg
      viewBox="0 0 960 720"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
    >
      <g className="max-lg:hidden">
        <text x={150} y={128} fontSize={13} className="fill-muted-foreground">
          Landing · 1440
        </text>
      </g>
      <rect
        x={150}
        y={140}
        width={580}
        height={420}
        rx={12}
        className="fill-card stroke-border"
        strokeWidth={1}
      />
      <circle cx={190} cy={180} r={10} className="fill-foreground/80" />
      <rect
        x={214}
        y={174}
        width={70}
        height={12}
        rx={6}
        className="fill-muted"
      />
      <rect
        x={560}
        y={170}
        width={46}
        height={18}
        rx={9}
        className="fill-muted"
      />
      <rect
        x={616}
        y={170}
        width={86}
        height={18}
        rx={9}
        className="fill-foreground/85"
      />
      <text
        x={184}
        y={292}
        fontSize={76}
        fontWeight={700}
        letterSpacing={-2}
        className="fill-foreground"
      >
        Aa
      </text>
      <rect
        x={186}
        y={318}
        width={150}
        height={10}
        rx={5}
        className="fill-muted"
      />
      <rect
        x={186}
        y={338}
        width={112}
        height={10}
        rx={5}
        className="fill-muted"
      />
      <line
        x1={SELECTION.x + SELECTION.width / 2}
        y1={120}
        x2={SELECTION.x + SELECTION.width / 2}
        y2={600}
        className="stroke-chart-5"
        strokeWidth={1}
        strokeDasharray="4 4"
        opacity={0.7}
      />
      <Floating delay={0} duration={7}>
        <rect
          x={SELECTION.x}
          y={SELECTION.y}
          width={SELECTION.width}
          height={SELECTION.height}
          rx={14}
          className="fill-brand"
          opacity={0.92}
        />
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4 }}
        >
          <rect
            x={SELECTION.x}
            y={SELECTION.y}
            width={SELECTION.width}
            height={SELECTION.height}
            className="fill-none stroke-brand"
            strokeWidth={1.5}
          />
          {SELECTION_CORNERS.map(([cornerX, cornerY]) => (
            <rect
              key={`${cornerX}-${cornerY}`}
              x={cornerX - HANDLE_SIZE / 2}
              y={cornerY - HANDLE_SIZE / 2}
              width={HANDLE_SIZE}
              height={HANDLE_SIZE}
              rx={2}
              className="fill-background stroke-brand"
              strokeWidth={1.5}
            />
          ))}
          <rect
            x={SELECTION.x + SELECTION.width / 2 - 40}
            y={SELECTION.y + SELECTION.height + 12}
            width={80}
            height={22}
            rx={5}
            className="fill-brand"
          />
          <text
            x={SELECTION.x + SELECTION.width / 2}
            y={SELECTION.y + SELECTION.height + 27}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            className="fill-on-brand tabular-nums"
          >
            240 × 160
          </text>
        </motion.g>
      </Floating>
      <Floating delay={0.4} duration={8}>
        <circle
          cx={712}
          cy={224}
          r={74}
          className="fill-chart-2"
          opacity={0.9}
        />
      </Floating>
      <Floating delay={0.8} duration={9}>
        <rect
          x={192}
          y={410}
          width={150}
          height={96}
          rx={28}
          className="fill-chart-4"
          opacity={0.9}
        />
      </Floating>
      <Floating delay={1.2} duration={6}>
        <polygon
          points="760,610 850,610 805,528"
          className="fill-chart-1"
          opacity={0.9}
        />
      </Floating>
      <Floating delay={1.6} duration={8.5}>
        <path
          d="M90 420 C 130 360, 170 470, 120 520 S 70 600, 128 640"
          className="fill-none stroke-chart-3"
          strokeWidth={6}
          strokeLinecap="round"
        />
      </Floating>
      <CollaboratorCursor
        name="Maya"
        fillClassName="fill-chart-1"
        path={{ x: [600, 690, 640, 600], y: [470, 250, 330, 470] }}
        duration={12}
      />
      <CollaboratorCursor
        name="Leo"
        fillClassName="fill-chart-2"
        path={{ x: [250, 300, 420, 250], y: [560, 450, 520, 560] }}
        duration={10}
        className="max-lg:hidden"
      />
    </svg>
  );
}

export function AuthCanvasHero({ variant }: AuthCanvasHeroProps) {
  const caption = CAPTIONS[variant];

  return (
    <div
      aria-hidden="true"
      className="relative h-36 shrink-0 overflow-hidden rounded-b-2xl border-b border-border bg-muted/40 lg:m-3 lg:h-auto lg:rounded-xl lg:border"
    >
      <div className="absolute inset-0 bg-[radial-gradient(color-mix(in_oklab,var(--color-foreground)_16%,transparent)_1px,transparent_1px)] bg-[size:20px_20px]" />
      <div className="absolute -top-1/4 -right-1/4 size-3/4 rounded-full bg-brand-soft blur-3xl" />
      <CanvasScene />
      <FakeToolbar />
      <div className="absolute bottom-6 left-6 max-w-md rounded-xl border border-border bg-background/75 px-5 py-4 backdrop-blur-md max-lg:hidden">
        <p className="text-2xl font-semibold tracking-tight text-foreground">
          {caption.title}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{caption.body}</p>
      </div>
    </div>
  );
}
