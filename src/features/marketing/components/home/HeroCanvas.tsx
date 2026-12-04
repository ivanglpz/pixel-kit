import { HeroCursor } from "@/features/marketing/components/home/HeroCursor";
import { HeroTypedText } from "@/features/marketing/components/home/HeroTypedText";
import { useCatalogFontStyle } from "@/features/marketing/hooks/useCatalogFontStyle";
import {
  beatTarget,
  heroDesign,
  selectedLayer,
  TYPE_GAP_MS,
  TYPE_INTERVAL_MS,
  type HeroBeat,
  type HeroDesign,
  type HeroSelectable,
  type HeroTheme,
} from "@/features/marketing/utils/hero-script";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Coffee, Sparkles, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";

interface HeroCanvasProps {
  readonly beat: HeroBeat;
  readonly animated: boolean;
}

interface SelectableProps {
  readonly layer: HeroSelectable;
  readonly design: HeroDesign;
  readonly beat: HeroBeat;
  readonly animated: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}

interface SectionProps {
  readonly design: HeroDesign;
  readonly beat: HeroBeat;
  readonly animated: boolean;
}

interface ThemedProps {
  readonly theme: HeroTheme;
}

const BRAND_ICONS: Readonly<Record<HeroDesign["id"], LucideIcon>> = {
  coffee: Coffee,
  mobile: Activity,
  brand: Sparkles,
};

const HANDLE_POSITIONS = [
  "-top-1 -left-1",
  "-top-1 -right-1",
  "-bottom-1 -left-1",
  "-bottom-1 -right-1",
] as const;

const RING_PERCENT = 72;

const RING_RADIUS = 40;

const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const FADE_IN = { opacity: 0, y: 6 } as const;
const FADE_SHOWN = { opacity: 1, y: 0 } as const;
const FADE_OUT = { opacity: 0, y: -6 } as const;
const FADE_TRANSITION = { duration: 0.45, ease: "easeOut" } as const;

function colorStyle(color: string): CSSProperties {
  return { color };
}

function Selectable({
  layer,
  design,
  beat,
  animated,
  className,
  children,
}: SelectableProps) {
  const isSelected = selectedLayer(beat) === layer;
  const isCursorHere = animated && beatTarget(beat) === layer;
  const box = design.boxes[layer];

  return (
    <div className={cn("relative", className)}>
      {children}
      <span
        className={cn(
          "pointer-events-none absolute -inset-0.5 outline-1 outline-brand transition-opacity duration-300",
          isSelected ? "opacity-100" : "opacity-0",
        )}
      >
        {HANDLE_POSITIONS.map((position) => (
          <span
            key={position}
            className={cn(
              "absolute size-2 border border-brand bg-white",
              position,
            )}
          />
        ))}
        <span className="absolute -top-5 left-0 rounded-sm bg-brand px-1 text-2xs whitespace-nowrap text-on-brand tabular-nums">
          {box.w} × {box.h}
        </span>
      </span>
      <HeroCursor active={isCursorHere} />
    </div>
  );
}

function BrandRow({ design }: { readonly design: HeroDesign }) {
  const t = useTranslations("landing.mock");
  const Icon = BRAND_ICONS[design.id];
  const { theme } = design;

  return (
    <div className="flex items-center gap-1.5">
      <Icon
        className="size-3.5 transition-colors duration-700"
        style={colorStyle(theme.primary)}
      />
      <span
        className="text-2xs font-semibold transition-colors duration-700"
        style={colorStyle(theme.text)}
      >
        {t(`designs.${design.id}.brand`)}
      </span>
      <span className="ml-auto flex gap-1.5">
        {[0, 1].map((dot) => (
          <span
            key={dot}
            className="h-1 w-5 rounded-full opacity-20 transition-colors duration-700"
            style={{ backgroundColor: theme.text }}
          />
        ))}
      </span>
    </div>
  );
}

function CoverBlock({ theme }: ThemedProps) {
  return (
    <span
      className="relative block h-14 overflow-hidden sm:h-20"
      style={{ backgroundColor: theme.accent, borderRadius: "0.5rem" }}
    >
      <span
        className="absolute -top-3 right-4 size-12 rounded-full opacity-90 sm:size-16"
        style={{ backgroundColor: theme.surface }}
      />
    </span>
  );
}

function CoverRings({ theme }: ThemedProps) {
  const filled = (RING_PERCENT / 100) * RING_CIRCUMFERENCE;

  return (
    <span className="relative flex h-24 items-center justify-center sm:h-32">
      <svg viewBox="0 0 100 100" className="size-20 -rotate-90 sm:size-28">
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="10"
          stroke={theme.accent}
          strokeOpacity="0.25"
        />
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          stroke={theme.primary}
          strokeDasharray={`${filled} ${RING_CIRCUMFERENCE}`}
        />
      </svg>
      <span
        className="absolute text-xs font-semibold sm:text-sm"
        style={{ color: theme.text }}
      >
        {RING_PERCENT}%
      </span>
    </span>
  );
}

function CoverSwatches({ theme }: ThemedProps) {
  const colors = [
    theme.primary,
    theme.accent,
    theme.text,
    theme.muted,
    theme.surface,
  ];

  return (
    <span className="flex h-10 gap-1.5 sm:h-14">
      {colors.map((color) => (
        <span
          key={color}
          className="flex-1 rounded-md border border-black/10"
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  );
}

function Cover({ theme }: ThemedProps) {
  if (theme.cover === "rings") return <CoverRings theme={theme} />;
  if (theme.cover === "swatches") return <CoverSwatches theme={theme} />;
  return <CoverBlock theme={theme} />;
}

function HeroHeadline({ design, beat, animated }: SectionProps) {
  const t = useTranslations("landing.mock");
  const fontStyle = useCatalogFontStyle(design.theme.font, 1);
  const { theme } = design;

  return (
    <Selectable
      layer="headline"
      design={design}
      beat={beat}
      animated={animated}
    >
      <p
        className="text-xl leading-tight transition-colors duration-700 sm:text-2xl"
        style={{ color: theme.text, fontFamily: fontStyle.style.fontFamily }}
      >
        <HeroTypedText
          key={design.id}
          text={t(`designs.${design.id}.headline`)}
          startDelayMs={TYPE_GAP_MS}
          animated={animated}
        />
      </p>
    </Selectable>
  );
}

function HeroIntro({ design, beat, animated }: SectionProps) {
  const t = useTranslations("landing.mock");
  const headlineLength = t(`designs.${design.id}.headline`).length;

  return (
    <Selectable layer="intro" design={design} beat={beat} animated={animated}>
      <p
        className="text-2xs transition-colors duration-700 sm:text-xs"
        style={{ color: design.theme.muted }}
      >
        <HeroTypedText
          key={design.id}
          text={t(`designs.${design.id}.intro`)}
          startDelayMs={TYPE_GAP_MS + headlineLength * TYPE_INTERVAL_MS + 200}
          animated={animated}
        />
      </p>
    </Selectable>
  );
}

function HeroButton({ design, beat, animated }: SectionProps) {
  const t = useTranslations("landing.mock");
  const { theme } = design;

  return (
    <Selectable layer="button" design={design} beat={beat} animated={animated}>
      <span
        className="block w-fit px-3 py-1 text-2xs font-medium transition-[background-color,color,border-radius] duration-700"
        style={{
          backgroundColor: theme.primary,
          color: theme.surface,
          borderRadius: theme.buttonRadius,
        }}
      >
        {t(`designs.${design.id}.button`)}
      </span>
    </Selectable>
  );
}

function HeroCover({ design, beat, animated }: SectionProps) {
  return (
    <Selectable layer="cover" design={design} beat={beat} animated={animated}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={design.id}
          initial={animated ? FADE_IN : false}
          animate={FADE_SHOWN}
          exit={FADE_OUT}
          transition={FADE_TRANSITION}
        >
          <Cover theme={design.theme} />
        </motion.div>
      </AnimatePresence>
    </Selectable>
  );
}

export function HeroCanvas({ beat, animated }: HeroCanvasProps) {
  const t = useTranslations("landing.mock");
  const design = heroDesign(beat.design);
  const { theme } = design;

  return (
    <div
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-[width] duration-700 ease-out"
      style={{ width: `min(78%, ${theme.frameRem}rem)` }}
    >
      <p className="mb-1 text-2xs text-subtle">
        {t(`designs.${design.id}.layers.root`)}
      </p>
      <div
        className="flex flex-col gap-3 p-4 shadow-sm transition-[background-color,border-radius] duration-700 sm:gap-4 sm:p-5"
        style={{ backgroundColor: theme.surface, borderRadius: theme.radius }}
      >
        <BrandRow design={design} />
        <HeroHeadline design={design} beat={beat} animated={animated} />
        <HeroIntro design={design} beat={beat} animated={animated} />
        <HeroButton design={design} beat={beat} animated={animated} />
        <HeroCover design={design} beat={beat} animated={animated} />
      </div>
    </div>
  );
}
