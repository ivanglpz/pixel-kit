import { CanvasScene } from "@/components/canvas-art/CanvasScene";
import { DotGrid } from "@/components/canvas-art/DotGrid";
import { FakeToolbar } from "@/components/canvas-art/FakeToolbar";
import { cn } from "@/lib/utils";
import { Circle, Frame, Square, Type, type LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

interface LayerRow {
  readonly nameKey:
    | "layerHero"
    | "layerTitle"
    | "layerButton"
    | "layerEllipse"
    | "layerFooter";
  readonly Icon: LucideIcon;
  readonly depth: 0 | 1;
  readonly selected: boolean;
}

interface PanelLabelProps {
  readonly children: string;
}

const LAYERS: readonly LayerRow[] = [
  { nameKey: "layerHero", Icon: Frame, depth: 0, selected: false },
  { nameKey: "layerTitle", Icon: Type, depth: 1, selected: false },
  { nameKey: "layerButton", Icon: Square, depth: 1, selected: true },
  { nameKey: "layerEllipse", Icon: Circle, depth: 1, selected: false },
  { nameKey: "layerFooter", Icon: Frame, depth: 0, selected: false },
];

const GEOMETRY = [
  ["X", "392"],
  ["Y", "300"],
  ["W", "240"],
  ["H", "160"],
] as const;

const SWATCHES = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-brand",
] as const;

const AVATARS = [
  { initial: "M", className: "bg-chart-1" },
  { initial: "L", className: "bg-chart-2" },
] as const;

function PanelLabel({ children }: PanelLabelProps) {
  return (
    <p className="px-3 pt-3 pb-2 text-2xs font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </p>
  );
}

function LayersPanel() {
  const t = useTranslations("landing.mock");

  return (
    <div className="w-44 shrink-0 border-r border-border bg-card max-md:hidden">
      <PanelLabel>{t("layers")}</PanelLabel>
      <ul className="flex flex-col gap-0.5 px-1.5">
        {LAYERS.map(({ nameKey, Icon, depth, selected }) => (
          <li
            key={nameKey}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground",
              depth === 1 && "pl-6",
              selected && "bg-brand-soft text-foreground",
            )}
          >
            <Icon className={cn("size-3.5", selected && "text-brand")} />
            {t(nameKey)}
          </li>
        ))}
      </ul>
      <PanelLabel>{t("pages")}</PanelLabel>
      <div className="flex flex-col gap-0.5 px-1.5 text-xs text-muted-foreground">
        <span className="rounded-md px-2 py-1.5 text-foreground">
          {t("pageDesktop")}
        </span>
        <span className="rounded-md px-2 py-1.5">{t("pageMobile")}</span>
      </div>
    </div>
  );
}

function PropertiesPanel() {
  const t = useTranslations("landing.mock");

  return (
    <div className="w-52 shrink-0 border-l border-border bg-card max-lg:hidden">
      <PanelLabel>{t("position")}</PanelLabel>
      <div className="grid grid-cols-2 gap-1.5 px-3">
        {GEOMETRY.map(([axis, value]) => (
          <span
            key={axis}
            className="flex items-center gap-2 rounded-md bg-muted px-2 py-1.5 text-xs"
          >
            <span className="text-muted-foreground">{axis}</span>
            <span className="tabular-nums text-foreground">{value}</span>
          </span>
        ))}
      </div>
      <PanelLabel>{t("fill")}</PanelLabel>
      <div className="flex gap-1.5 px-3">
        {SWATCHES.map((swatch) => (
          <span
            key={swatch}
            className={cn(
              "size-6 rounded-md ring-offset-2 ring-offset-card",
              swatch,
              swatch === "bg-brand" && "ring-2 ring-brand",
            )}
          />
        ))}
      </div>
      <PanelLabel>{t("layout")}</PanelLabel>
      <div className="mx-3 flex items-center justify-between rounded-md bg-muted px-2 py-1.5 text-xs text-foreground">
        {t("autoLayout")}
        <span className="flex h-4 w-7 items-center justify-end rounded-full bg-brand p-0.5">
          <span className="size-3 rounded-full bg-background" />
        </span>
      </div>
    </div>
  );
}

function TitleBar() {
  const t = useTranslations("landing.mock");

  return (
    <div className="flex h-9 shrink-0 items-center gap-3 border-b border-border bg-card px-3">
      <div className="flex gap-1.5">
        <span className="size-2.5 rounded-full bg-muted-foreground/30" />
        <span className="size-2.5 rounded-full bg-muted-foreground/30" />
        <span className="size-2.5 rounded-full bg-muted-foreground/30" />
      </div>
      <span className="flex-1 text-center text-xs font-medium text-muted-foreground">
        {t("fileName")}
      </span>
      <div className="flex -space-x-1.5">
        {AVATARS.map(({ initial, className }) => (
          <span
            key={initial}
            className={cn(
              "flex size-5 items-center justify-center rounded-full text-[10px] font-semibold text-white ring-2 ring-card",
              className,
            )}
          >
            {initial}
          </span>
        ))}
      </div>
    </div>
  );
}

export function HeroEditorMock() {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
      className="relative mx-auto flex aspect-[4/3] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-foreground/5 md:aspect-[16/10]"
    >
      <TitleBar />
      <div className="flex min-h-0 flex-1">
        <LayersPanel />
        <div className="relative min-w-0 flex-1 overflow-hidden bg-muted/40">
          <DotGrid />
          <CanvasScene />
          <FakeToolbar className="bottom-4" />
        </div>
        <PropertiesPanel />
      </div>
    </motion.div>
  );
}
