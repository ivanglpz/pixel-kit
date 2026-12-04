import {
  MockLayerRow,
  MockSectionHeader,
  MockTabs,
  MockToolbar,
  type MockLayerKind,
} from "@/features/marketing/components/editor-mock/MockPrimitives";
import { HeroCanvas } from "@/features/marketing/components/home/HeroCanvas";
import { HeroCursor } from "@/features/marketing/components/home/HeroCursor";
import { HeroInspector } from "@/features/marketing/components/home/HeroInspector";
import { useHeroBeat } from "@/features/marketing/hooks/useHeroBeat";
import {
  beatTarget,
  heroDesign,
  HERO_DESIGN_IDS,
  nextDesignIndex,
  selectedLayer,
  type HeroBeat,
} from "@/features/marketing/utils/hero-script";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { House, Plus, User } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

interface HeroBeatProps {
  readonly beat: HeroBeat;
}

interface AppBarProps extends HeroBeatProps {
  readonly animated: boolean;
}

interface MockLayer {
  readonly id: "root" | "nav" | "headline" | "intro" | "button" | "cover";
  readonly kind: MockLayerKind;
  readonly depth: number;
  readonly expanded: boolean | null;
}

const SIDEBAR_TABS = ["layers", "assets", "variables"] as const;

const PAGE_KEYS = ["one", "two", "three"] as const;

const PROJECT_LABELS = {
  coffee: "projectCoffee",
  mobile: "projectMobile",
  brand: "projectBrand",
} as const;

const LAYERS: readonly MockLayer[] = [
  { id: "root", kind: "FRAME", depth: 0, expanded: true },
  { id: "nav", kind: "FRAME", depth: 1, expanded: false },
  { id: "headline", kind: "TEXT", depth: 1, expanded: null },
  { id: "intro", kind: "TEXT", depth: 1, expanded: null },
  { id: "button", kind: "FRAME", depth: 1, expanded: false },
  { id: "cover", kind: "IMAGE", depth: 1, expanded: null },
];

const LIST_ENTER =
  "animate-in fade-in slide-in-from-left-1.5 fill-mode-backwards duration-300";
const STAGGER_MS = 40;

function staggerStyle(index: number): CSSProperties {
  return { animationDelay: `${index * STAGGER_MS}ms` };
}

function AppBar({ beat, animated }: AppBarProps) {
  const t = useTranslations("landing.mock");
  const isTabTarget = animated && beatTarget(beat) === "tab";
  const cursorTab = nextDesignIndex(beat);

  return (
    <div className="flex h-10 shrink-0 items-center gap-1 border-b border-edge bg-panel px-2">
      <span className="flex size-8 items-center justify-center rounded-md text-subtle">
        <House className="size-4" />
      </span>
      {HERO_DESIGN_IDS.map((id, index) => (
        <span
          key={id}
          className={cn(
            "relative flex h-8 w-36 min-w-0 items-center rounded-md pr-1 pl-2 text-xs text-subtle transition-colors duration-300",
            index === beat.design && "bg-selected font-medium text-text",
            index !== beat.design && "max-sm:hidden",
          )}
        >
          <span className="truncate">{t(PROJECT_LABELS[id])}</span>
          <HeroCursor active={isTabTarget && index === cursorTab} />
        </span>
      ))}
      <span className="flex size-8 items-center justify-center rounded-md text-subtle">
        <Plus className="size-4" />
      </span>
      <span className="ml-auto flex size-6 items-center justify-center rounded-full bg-field text-subtle">
        <User className="size-3.5" />
      </span>
    </div>
  );
}

function PagesList({ beat }: HeroBeatProps) {
  const t = useTranslations("landing.mock");
  const tEditor = useTranslations("editorMock");
  const design = heroDesign(beat.design);

  return (
    <div className="border-b border-edge">
      <MockSectionHeader title={tEditor("pages")} />
      <div className="flex flex-col gap-px px-2 pb-2">
        {PAGE_KEYS.map((page, index) => (
          <span
            key={`${design.id}-${page}`}
            style={staggerStyle(index)}
            className={cn(
              "flex h-7 items-center rounded-md px-2 text-xs text-text",
              LIST_ENTER,
              index === 0 && "bg-selected",
            )}
          >
            {t(`designs.${design.id}.pages.${page}`)}
          </span>
        ))}
      </div>
    </div>
  );
}

function LeftSidebar({ beat }: HeroBeatProps) {
  const t = useTranslations("landing.mock");
  const tEditor = useTranslations("editorMock");
  const design = heroDesign(beat.design);
  const selected = selectedLayer(beat);

  return (
    <div className="flex min-h-0 flex-col overflow-hidden border-r border-edge bg-panel max-md:hidden">
      <MockTabs
        tabs={SIDEBAR_TABS.map((tab) => tEditor(`tabs.${tab}`))}
        active={tEditor("tabs.layers")}
      />
      <PagesList beat={beat} />
      <MockSectionHeader title={tEditor("layers")} />
      <div className="flex flex-col gap-px px-2">
        {LAYERS.map((layer, index) => (
          <div
            key={`${design.id}-${layer.id}`}
            style={staggerStyle(index)}
            className={LIST_ENTER}
          >
            <MockLayerRow
              kind={layer.kind}
              name={t(`designs.${design.id}.layers.${layer.id}`)}
              depth={layer.depth}
              expanded={layer.expanded}
              selected={layer.id === selected}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function HeroEditorMock() {
  const { containerRef, beat, isAnimated } = useHeroBeat();

  return (
    <motion.div
      ref={containerRef}
      aria-hidden="true"
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
      className="relative mx-auto flex aspect-[4/3] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-edge bg-panel text-text shadow-xl shadow-foreground/5 select-none md:aspect-[16/10]"
    >
      <AppBar beat={beat} animated={isAnimated} />
      <div className="grid min-h-0 flex-1 grid-cols-[40px_minmax(0,1fr)] md:grid-cols-[184px_40px_minmax(0,1fr)] lg:grid-cols-[184px_40px_minmax(0,1fr)_208px]">
        <LeftSidebar beat={beat} />
        <MockToolbar
          activeTool={isAnimated && beat.step < 2 ? "TEXT" : "MOVE"}
        />
        <div className="relative min-w-0 overflow-hidden bg-bg">
          <HeroCanvas beat={beat} animated={isAnimated} />
        </div>
        <HeroInspector beat={beat} />
      </div>
    </motion.div>
  );
}
