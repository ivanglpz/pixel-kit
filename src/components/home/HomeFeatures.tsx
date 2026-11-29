import { DotGrid } from "@/components/canvas-art/DotGrid";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Download,
  Frame,
  Image as ImageIcon,
  MoveRight,
  Search,
  Square,
  Type,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

interface Feature {
  readonly title: string;
  readonly description: string;
  readonly Illustration: () => ReactNode;
  readonly wide: boolean;
}

interface IllustrationFrameProps {
  readonly children: ReactNode;
  readonly className?: string;
}

const CANVAS_FRAMES = [
  { x: 40, y: 34, width: 120, height: 92, fillClassName: "fill-chart-2" },
  { x: 190, y: 54, width: 110, height: 78, fillClassName: "fill-chart-4" },
  { x: 330, y: 26, width: 130, height: 104, fillClassName: "fill-chart-1" },
] as const;

const ICON_GRID: readonly {
  readonly name: string;
  readonly Icon: LucideIcon;
}[] = [
  { name: "arrow-right", Icon: ArrowRight },
  { name: "arrow-up-right", Icon: ArrowUpRight },
  { name: "arrow-down", Icon: ArrowDown },
  { name: "move-right", Icon: MoveRight },
];

const CATALOG_QUERY = "Search fonts";

const FONT_SAMPLES = [
  { name: "Sans serif", className: "font-sans font-semibold" },
  { name: "Serif", className: "font-serif" },
  { name: "Monospace", className: "font-mono" },
] as const;

const LAYER_TREE: readonly {
  readonly name: string;
  readonly Icon: LucideIcon;
  readonly depth: number;
  readonly active: boolean;
}[] = [
  { name: "Home", Icon: Frame, depth: 0, active: false },
  { name: "Header", Icon: Frame, depth: 1, active: false },
  { name: "Title", Icon: Type, depth: 1, active: true },
  { name: "Cover", Icon: ImageIcon, depth: 1, active: false },
  { name: "Card", Icon: Square, depth: 1, active: false },
];

const CANVAS_BADGE = "Own renderer · Web Worker";

const PAGE_TABS = ["Desktop", "Tablet", "Mobile"] as const;

const HISTORY_LABELS = { undo: "Undo", saved: "Saved" } as const;

const EXPORT_BADGE = "PNG · 2x";

const HISTORY_STEPS = [0, 1, 2, 3, 4] as const;

function IllustrationFrame({ children, className }: IllustrationFrameProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative h-44 overflow-hidden rounded-xl bg-muted/50",
        className,
      )}
    >
      {children}
    </div>
  );
}

function CanvasIllustration() {
  return (
    <IllustrationFrame>
      <DotGrid />
      <svg
        viewBox="0 0 500 160"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        {CANVAS_FRAMES.map(({ fillClassName, ...frame }) => (
          <g key={frame.x}>
            <rect
              {...frame}
              rx={8}
              className="fill-card stroke-border"
              strokeWidth={1}
            />
            <rect
              x={frame.x + 12}
              y={frame.y + 14}
              width={frame.width * 0.45}
              height={8}
              rx={4}
              className="fill-muted"
            />
            <rect
              x={frame.x + 12}
              y={frame.y + 30}
              width={frame.width - 24}
              height={frame.height - 44}
              rx={6}
              className={fillClassName}
              opacity={0.85}
            />
          </g>
        ))}
        <motion.g
          animate={{ x: [0, 150, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        >
          <rect
            x={24}
            y={14}
            width={196}
            height={132}
            rx={10}
            className="fill-brand/5 stroke-brand"
            strokeWidth={1.5}
            strokeDasharray="6 5"
          />
        </motion.g>
      </svg>
      <span className="absolute right-3 bottom-3 rounded-md border border-border bg-card px-2 py-1 text-2xs font-medium text-muted-foreground tabular-nums">
        {CANVAS_BADGE}
      </span>
    </IllustrationFrame>
  );
}

function AutoLayoutIllustration() {
  const reduceMotion = useReducedMotion();

  return (
    <IllustrationFrame className="flex items-center justify-center">
      <DotGrid />
      <div className="relative flex flex-col items-start gap-2">
        <span className="rounded-md bg-brand px-1.5 py-0.5 text-2xs font-semibold text-on-brand">
          gap 16 · padding 16
        </span>
        <div className="flex items-center gap-4 rounded-xl border border-dashed border-brand bg-card p-4">
          <span className="h-10 w-12 rounded-lg bg-chart-2" />
          <motion.span
            className="h-10 w-14 rounded-lg bg-chart-4"
            initial={{ width: 56 }}
            animate={reduceMotion ? { width: 56 } : { width: [56, 104, 56] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
          <span className="h-10 w-10 rounded-lg bg-chart-1" />
        </div>
      </div>
    </IllustrationFrame>
  );
}

function CatalogIllustration() {
  return (
    <IllustrationFrame className="flex flex-col gap-2.5 p-4">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground">
        <Search className="size-3.5 text-muted-foreground" />
        {CATALOG_QUERY}
        <span className="h-3.5 w-px animate-pulse bg-brand motion-reduce:animate-none" />
      </div>
      <ul className="flex flex-col gap-0.5 rounded-lg bg-card p-1.5">
        {FONT_SAMPLES.map(({ name, className }, index) => (
          <li
            key={name}
            className={cn(
              "flex items-center justify-between rounded-md px-2 py-1 text-sm text-foreground",
              className,
              index === 0 && "bg-brand-soft",
            )}
          >
            {name}
            <span className="font-sans text-2xs text-muted-foreground">Aa</span>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        {ICON_GRID.map(({ name, Icon }, index) => (
          <span
            key={name}
            className={cn(
              "flex h-8 flex-1 items-center justify-center rounded-lg bg-card text-muted-foreground",
              index === 1 && "text-brand ring-2 ring-brand",
            )}
          >
            <Icon className="size-4" />
          </span>
        ))}
      </div>
    </IllustrationFrame>
  );
}

function LayersIllustration() {
  return (
    <IllustrationFrame className="flex flex-col gap-2 p-4">
      <div className="flex gap-1">
        {PAGE_TABS.map((page, index) => (
          <span
            key={page}
            className={cn(
              "rounded-md px-2 py-1 text-2xs font-medium text-muted-foreground",
              index === 0 && "bg-brand-soft text-foreground",
            )}
          >
            {page}
          </span>
        ))}
      </div>
      <ul className="flex flex-col gap-0.5 rounded-lg bg-card p-1.5">
        {LAYER_TREE.map(({ name, Icon, depth, active }) => (
          <li
            key={name}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground",
              depth === 1 && "pl-6",
              active && "bg-brand-soft text-foreground",
            )}
          >
            {depth === 0 && <ChevronDown className="size-3" />}
            <Icon className={cn("size-3.5", active && "text-brand")} />
            {name}
          </li>
        ))}
      </ul>
    </IllustrationFrame>
  );
}

function HistoryIllustration() {
  return (
    <IllustrationFrame className="flex flex-col justify-center gap-5 px-6">
      <div className="relative flex items-center justify-between">
        <span className="absolute inset-x-2 top-1/2 h-px -translate-y-1/2 bg-border" />
        {HISTORY_STEPS.map((step) => (
          <span
            key={step}
            className={cn(
              "relative size-3.5 rounded-full border-2 border-border bg-card",
              step === HISTORY_STEPS.length - 1 && "border-brand bg-brand",
            )}
          >
            {step === HISTORY_STEPS.length - 1 && (
              <span className="absolute -inset-1.5 animate-ping rounded-full bg-brand/30 motion-reduce:animate-none" />
            )}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground">
          <Undo2 className="size-3.5 text-muted-foreground" />
          {HISTORY_LABELS.undo}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground">
          <Check className="size-3.5 text-chart-2" />
          {HISTORY_LABELS.saved}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground">
          <Download className="size-3.5 text-brand" />
          {EXPORT_BADGE}
        </span>
      </div>
    </IllustrationFrame>
  );
}

const COPY = {
  eyebrow: "Features",
  title: "A real design editor, built for the web.",
} as const;

const FEATURES: readonly Feature[] = [
  {
    title: "A native canvas, built for speed",
    description:
      "Our own renderer draws every frame in a Web Worker, so panning and zooming stay smooth even on big files.",
    Illustration: CanvasIllustration,
    wide: true,
  },
  {
    title: "Auto layout",
    description:
      "Stack, space and align with flex rules that adapt as content changes.",
    Illustration: AutoLayoutIllustration,
    wide: false,
  },
  {
    title: "Fonts and icons",
    description:
      "Search a catalog of web fonts and icon sets, then drop them straight onto the canvas.",
    Illustration: CatalogIllustration,
    wide: false,
  },
  {
    title: "Pages and layers",
    description:
      "Split a project into pages and organize each one in nested layers.",
    Illustration: LayersIllustration,
    wide: false,
  },
  {
    title: "Undo, autosave, export",
    description:
      "Every change is saved as you go. Undo anything, then export any frame to PNG.",
    Illustration: HistoryIllustration,
    wide: false,
  },
];

export function HomeFeatures() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-20 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-brand">{COPY.eyebrow}</p>
          <h2
            id="features-title"
            className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            {COPY.title}
          </h2>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, description, Illustration, wide }, index) => (
            <motion.li
              key={title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
              className={cn(
                "flex flex-col gap-5 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5",
                wide && "sm:col-span-2",
              )}
            >
              <Illustration />
              <div className="px-1 pb-1">
                <h3 className="text-base font-semibold text-foreground">
                  {title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {description}
                </p>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
