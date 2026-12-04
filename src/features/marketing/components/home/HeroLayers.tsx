import { HeroCursor } from "@/features/marketing/components/home/HeroCursor";
import { HeroTypedText } from "@/features/marketing/components/home/HeroTypedText";
import { useCatalogFontStyle } from "@/features/marketing/hooks/useCatalogFontStyle";
import {
  beatTarget,
  selectedLayer,
  TYPE_GAP_MS,
  TYPE_INTERVAL_MS,
  type HeroBeat,
  type HeroBox,
  type HeroDesign,
  type HeroDesignId,
  type HeroSelectable,
} from "@/features/marketing/utils/hero-script";
import { cn } from "@/lib/utils";
import { ArrowRight, Download, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";

export interface HeroScreenProps {
  readonly design: HeroDesign;
  readonly beat: HeroBeat;
  readonly animated: boolean;
}

export interface LayerProps extends HeroScreenProps {
  readonly className?: string | undefined;
  readonly style?: CSSProperties | undefined;
}

interface SelectableProps extends HeroScreenProps {
  readonly layer: HeroSelectable;
  readonly isHug?: boolean;
  readonly className?: string | undefined;
  readonly style?: CSSProperties | undefined;
  readonly children: ReactNode;
}

interface ButtonLook {
  readonly radius: string;
  readonly icon: LucideIcon;
  readonly isSplit: boolean;
  readonly size: string;
  readonly weight: number;
}

interface HeadlineLook {
  readonly leading: number;
  readonly tracking: string;
}

const HANDLE_POSITIONS = [
  "-top-1 -left-1",
  "-top-1 -right-1",
  "-bottom-1 -left-1",
  "-bottom-1 -right-1",
] as const;

const BODY_FONT = "Inter";

const BODY_SIZE_PX = 14;

const BUTTON_LOOKS: Readonly<Record<HeroDesignId, ButtonLook>> = {
  coffee: {
    radius: "9999px",
    icon: ArrowRight,
    isSplit: false,
    size: "0.8125rem",
    weight: 600,
  },
  mobile: {
    radius: "16px",
    icon: ArrowRight,
    isSplit: true,
    size: "0.9375rem",
    weight: 600,
  },
  brand: {
    radius: "8px",
    icon: Download,
    isSplit: false,
    size: "0.8125rem",
    weight: 600,
  },
};

const HEADLINE_LOOKS: Readonly<Record<HeroDesignId, HeadlineLook>> = {
  coffee: { leading: 1.1, tracking: "-0.01em" },
  mobile: { leading: 1.1, tracking: "-0.02em" },
  brand: { leading: 1.02, tracking: "-0.01em" },
};

function headlineStyle(
  design: HeroDesign,
  font: CSSProperties,
  look: HeadlineLook,
): CSSProperties {
  return {
    color: design.theme.text,
    fontFamily: font.fontFamily,
    fontWeight: font.fontWeight,
    fontSize: Number(design.headlineSize),
    lineHeight: look.leading,
    letterSpacing: look.tracking,
  };
}

export function at(left: number, top: number): CSSProperties {
  return { left, top };
}

function SelectionFrame({
  box,
  isSelected,
}: {
  readonly box: HeroBox;
  readonly isSelected: boolean;
}) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute -inset-0.5 z-30 outline-[1.5px] outline-brand transition-opacity duration-300",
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
  );
}

export function Selectable({
  layer,
  design,
  beat,
  animated,
  isHug = false,
  className,
  style,
  children,
}: SelectableProps) {
  const box = design.boxes[layer];

  return (
    <div
      className={cn("relative", className)}
      style={{
        width: Number(box.w),
        height: isHug ? undefined : Number(box.h),
        ...style,
      }}
    >
      {children}
      <SelectionFrame box={box} isSelected={selectedLayer(beat) === layer} />
      <HeroCursor active={animated && beatTarget(beat) === layer} />
    </div>
  );
}

export function HeroHeadline({
  design,
  beat,
  animated,
  className,
  style,
}: LayerProps) {
  const t = useTranslations("landing.mock");
  const fontStyle = useCatalogFontStyle(design.theme.font, 1);
  const look = HEADLINE_LOOKS[design.id];

  return (
    <Selectable
      layer="headline"
      design={design}
      beat={beat}
      animated={animated}
      isHug
      className={className}
      style={style}
    >
      <p
        className="text-balance"
        style={headlineStyle(design, fontStyle.style, look)}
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

export function HeroIntro({
  design,
  beat,
  animated,
  className,
  style,
}: LayerProps) {
  const t = useTranslations("landing.mock");
  const fontStyle = useCatalogFontStyle(BODY_FONT, 1);
  const headlineLength = t(`designs.${design.id}.headline`).length;

  return (
    <Selectable
      layer="intro"
      design={design}
      beat={beat}
      animated={animated}
      isHug
      className={className}
      style={style}
    >
      <p
        style={{
          color: design.theme.muted,
          fontFamily: fontStyle.style.fontFamily,
          fontSize: BODY_SIZE_PX,
          lineHeight: 1.55,
        }}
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

function ButtonFace({ design }: Pick<HeroScreenProps, "design">) {
  const t = useTranslations("landing.mock");
  const { theme } = design;
  const look = BUTTON_LOOKS[design.id];
  const Icon = look.icon;

  return (
    <span
      className={cn(
        "flex size-full items-center shadow-sm",
        look.isSplit ? "justify-between" : "justify-center",
      )}
      style={{
        backgroundColor: theme.primary,
        color: theme.surface,
        borderRadius: look.radius,
        columnGap: Number(design.gap),
        paddingInline: Number(design.padding),
        fontSize: look.size,
        fontWeight: look.weight,
      }}
    >
      <span>{t(`designs.${design.id}.button`)}</span>
      {look.isSplit ? (
        <span
          className="flex size-7 items-center justify-center rounded-full"
          style={{ backgroundColor: theme.surface, color: theme.text }}
        >
          <Icon className="size-4" />
        </span>
      ) : (
        <Icon className="size-4" />
      )}
    </span>
  );
}

export function HeroButton({
  design,
  beat,
  animated,
  className,
  style,
}: LayerProps) {
  return (
    <Selectable
      layer="button"
      design={design}
      beat={beat}
      animated={animated}
      className={className}
      style={style}
    >
      <ButtonFace design={design} />
    </Selectable>
  );
}
