import {
  MockDimensionsSection,
  MockExportSection,
  MockFillSection,
  MockInspectorHeader,
  MockPositionSection,
  MockTypographySection,
} from "@/features/marketing/components/editor-mock/MockInspector";
import {
  MockLayerRow,
  MockSectionHeader,
  MockTabs,
  MockToolbar,
  type MockLayerKind,
} from "@/features/marketing/components/editor-mock/MockPrimitives";
import { useCatalogFontStyle } from "@/features/marketing/hooks/useCatalogFontStyle";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Coffee, House, Plus, Type, User } from "lucide-react";
import { useTranslations } from "next-intl";

interface MockLayer {
  readonly id: string;
  readonly kind: MockLayerKind;
  readonly name: "home" | "nav" | "headline" | "intro" | "button" | "cover";
  readonly depth: number;
  readonly expanded: boolean | null;
}

const BRAND_NAME = "Aurora";

const FRAME_SIZE = "420 × 96";

const SIDEBAR_TABS = ["layers", "assets", "variables"] as const;

const PROJECT_TABS = [
  "projectCoffee",
  "projectMobile",
  "projectBrand",
] as const;

const PAGES = ["pageHome", "pageMenu", "pageCheckout"] as const;

const SELECTED_LAYER = "headline";

const HEADLINE_FONT = "Playfair Display";

const DESIGN_COLORS = {
  primary: "#6D5DFC",
  accent: "#F97362",
  surface: "#FFFDF8",
  text: "#1C1917",
  muted: "#78716C",
} as const;

const LAYERS: readonly MockLayer[] = [
  { id: "home", kind: "FRAME", name: "home", depth: 0, expanded: true },
  { id: "nav", kind: "FRAME", name: "nav", depth: 1, expanded: false },
  { id: "headline", kind: "TEXT", name: "headline", depth: 1, expanded: null },
  { id: "intro", kind: "TEXT", name: "intro", depth: 1, expanded: null },
  { id: "button", kind: "FRAME", name: "button", depth: 1, expanded: false },
  { id: "cover", kind: "IMAGE", name: "cover", depth: 1, expanded: null },
];

const HANDLE_POSITIONS = [
  "-top-1 -left-1",
  "-top-1 -right-1",
  "-bottom-1 -left-1",
  "-bottom-1 -right-1",
] as const;

function AppBar() {
  const t = useTranslations("landing.mock");

  return (
    <div className="flex h-10 shrink-0 items-center gap-1 border-b border-edge bg-panel px-2">
      <span className="flex size-8 items-center justify-center rounded-md text-subtle">
        <House className="size-4" />
      </span>
      {PROJECT_TABS.map((name, index) => (
        <span
          key={name}
          className={cn(
            "flex h-8 w-36 min-w-0 items-center rounded-md pr-1 pl-2 text-xs text-subtle",
            index === 0 && "bg-selected font-medium text-text",
            index > 0 && "max-sm:hidden",
          )}
        >
          <span className="truncate">{t(name)}</span>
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

function PagesList() {
  const t = useTranslations("landing.mock");
  const tEditor = useTranslations("editorMock");

  return (
    <div className="border-b border-edge">
      <MockSectionHeader title={tEditor("pages")} />
      <div className="flex flex-col gap-px px-2 pb-2">
        {PAGES.map((page, index) => (
          <span
            key={page}
            className={cn(
              "flex h-7 items-center rounded-md px-2 text-xs text-text",
              index === 0 && "bg-selected",
            )}
          >
            {t(page)}
          </span>
        ))}
      </div>
    </div>
  );
}

function LeftSidebar() {
  const tEditor = useTranslations("editorMock");

  return (
    <div className="flex min-h-0 flex-col overflow-hidden border-r border-edge bg-panel max-md:hidden">
      <MockTabs
        tabs={SIDEBAR_TABS.map((tab) => tEditor(`tabs.${tab}`))}
        active={tEditor("tabs.layers")}
      />
      <PagesList />
      <MockSectionHeader title={tEditor("layers")} />
      <div className="flex flex-col gap-px px-2">
        {LAYERS.map((layer) => (
          <MockLayerRow
            key={layer.id}
            kind={layer.kind}
            name={tEditor(`layerNames.${layer.name}`)}
            depth={layer.depth}
            expanded={layer.expanded}
            selected={layer.id === SELECTED_LAYER}
          />
        ))}
      </div>
    </div>
  );
}

function BrandRow() {
  return (
    <div className="flex items-center gap-1.5">
      <Coffee className="size-3.5" style={{ color: DESIGN_COLORS.primary }} />
      <span
        className="text-2xs font-semibold"
        style={{ color: DESIGN_COLORS.text }}
      >
        {BRAND_NAME}
      </span>
      <span className="ml-auto flex gap-1.5">
        <span
          className="h-1 w-5 rounded-full opacity-20"
          style={{ backgroundColor: DESIGN_COLORS.text }}
        />
        <span
          className="h-1 w-5 rounded-full opacity-20"
          style={{ backgroundColor: DESIGN_COLORS.text }}
        />
      </span>
    </div>
  );
}

function SelectedHeadline() {
  const t = useTranslations("landing.mock");
  const headlineStyle = useCatalogFontStyle(HEADLINE_FONT, 1);

  return (
    <div className="relative outline-1 outline-brand">
      <p
        className="text-xl leading-tight sm:text-2xl"
        style={{
          color: DESIGN_COLORS.text,
          fontFamily: headlineStyle.style.fontFamily,
        }}
      >
        {t("headline")}
      </p>
      {HANDLE_POSITIONS.map((position) => (
        <span
          key={position}
          className={cn(
            "absolute size-2 border border-brand bg-white",
            position,
          )}
        />
      ))}
      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 rounded-sm bg-brand px-1 text-2xs text-on-brand tabular-nums">
        {FRAME_SIZE}
      </span>
    </div>
  );
}

function CanvasFrame() {
  const t = useTranslations("landing.mock");
  const tEditor = useTranslations("editorMock");

  return (
    <div className="absolute top-1/2 left-1/2 w-[min(78%,24rem)] -translate-x-1/2 -translate-y-1/2">
      <p className="mb-1 text-2xs text-subtle">{tEditor("layerNames.home")}</p>
      <div
        className="flex flex-col gap-3 p-4 shadow-sm sm:gap-4 sm:p-5"
        style={{ backgroundColor: DESIGN_COLORS.surface }}
      >
        <BrandRow />
        <SelectedHeadline />
        <p
          className="mt-3 text-2xs sm:text-xs"
          style={{ color: DESIGN_COLORS.muted }}
        >
          {t("intro")}
        </p>
        <span
          className="w-fit rounded-full px-3 py-1 text-2xs font-medium text-white"
          style={{ backgroundColor: DESIGN_COLORS.primary }}
        >
          {t("button")}
        </span>
        <span
          className="h-14 rounded-lg sm:h-20"
          style={{ backgroundColor: DESIGN_COLORS.accent }}
        />
      </div>
    </div>
  );
}

function Inspector() {
  const t = useTranslations("editorMock");

  return (
    <div className="flex min-h-0 flex-col overflow-hidden border-l border-edge bg-panel max-lg:hidden">
      <MockInspectorHeader name={t("layerNames.headline")} icon={<Type />} />
      <MockPositionSection />
      <MockDimensionsSection />
      <MockTypographySection
        family={HEADLINE_FONT}
        weight={t("weightRegular")}
        size="40"
      />
      <MockFillSection hex={DESIGN_COLORS.text} variable="text/strong" />
      <MockExportSection />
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
      className="relative mx-auto flex aspect-[4/3] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-edge bg-panel text-text shadow-xl shadow-foreground/5 select-none md:aspect-[16/10]"
    >
      <AppBar />
      <div className="grid min-h-0 flex-1 grid-cols-[40px_minmax(0,1fr)] md:grid-cols-[184px_40px_minmax(0,1fr)] lg:grid-cols-[184px_40px_minmax(0,1fr)_208px]">
        <LeftSidebar />
        <MockToolbar activeTool="MOVE" />
        <div className="relative min-w-0 overflow-hidden bg-bg">
          <CanvasFrame />
        </div>
        <Inspector />
      </div>
    </motion.div>
  );
}
