import {
  MockExportSection,
  MockLayoutSection,
} from "@/features/marketing/components/editor-mock/MockInspector";
import {
  MockFontPanel,
  MockIconPanel,
  MockVariablesPanel,
} from "@/features/marketing/components/editor-mock/MockPanels";
import {
  MockLayerRow,
  MockPanel,
  MockSectionHeader,
  MockTabs,
  type MockLayerKind,
} from "@/features/marketing/components/editor-mock/MockPrimitives";
import { FONT_CATALOG, ICON_CATALOGS } from "@/editor/ui";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

interface Feature {
  readonly key:
    | "fonts"
    | "icons"
    | "variables"
    | "autoLayout"
    | "layers"
    | "export";
  readonly Illustration: () => ReactNode;
}

interface IllustrationFrameProps {
  readonly children: ReactNode;
}

interface FeatureLayer {
  readonly id: string;
  readonly kind: MockLayerKind;
  readonly name: "home" | "header" | "logo" | "title" | "cover" | "sketch";
  readonly depth: number;
  readonly expanded: boolean | null;
}

const ICON_SET_COUNT = ICON_CATALOGS.filter(
  (catalog) => catalog.group === "icons",
).length;

const LOGO_SET_COUNT = ICON_CATALOGS.filter(
  (catalog) => catalog.group === "logos",
).length;

const FONT_SAMPLES = [
  "Plus Jakarta Sans",
  "Playfair Display",
  "Caveat",
  "Space Mono",
  "Bebas Neue",
  "Pixelify Sans",
] as const;

const SIDEBAR_TABS = ["layers", "assets", "variables"] as const;

const FEATURE_PAGES = ["desktop", "mobile"] as const;

const FEATURE_LAYERS: readonly FeatureLayer[] = [
  { id: "home", kind: "FRAME", name: "home", depth: 0, expanded: true },
  { id: "header", kind: "FRAME", name: "header", depth: 1, expanded: true },
  { id: "logo", kind: "ICON", name: "logo", depth: 2, expanded: null },
  { id: "title", kind: "TEXT", name: "title", depth: 2, expanded: null },
  { id: "cover", kind: "IMAGE", name: "cover", depth: 1, expanded: null },
  { id: "sketch", kind: "DRAW", name: "sketch", depth: 1, expanded: null },
];

const SELECTED_FEATURE_LAYER = "title";

function IllustrationFrame({ children }: IllustrationFrameProps) {
  return (
    <div
      aria-hidden="true"
      className="relative h-60 overflow-hidden rounded-xl bg-muted/50 px-6 pt-6 select-none"
    >
      <MockPanel className="mx-auto w-full max-w-64">{children}</MockPanel>
    </div>
  );
}

function FontsIllustration() {
  return (
    <IllustrationFrame>
      <MockFontPanel
        families={FONT_SAMPLES}
        selectedFamily="Playfair Display"
      />
    </IllustrationFrame>
  );
}

function IconsIllustration() {
  return (
    <IllustrationFrame>
      <MockIconPanel catalogName="Lucide" />
    </IllustrationFrame>
  );
}

function VariablesIllustration() {
  return (
    <IllustrationFrame>
      <MockVariablesPanel activeMode="light" />
    </IllustrationFrame>
  );
}

function LayoutIllustration() {
  return (
    <IllustrationFrame>
      <MockLayoutSection gap="16" padding="24" />
    </IllustrationFrame>
  );
}

function LayersIllustration() {
  const t = useTranslations("editorMock");

  return (
    <IllustrationFrame>
      <MockTabs
        tabs={SIDEBAR_TABS.map((tab) => t(`tabs.${tab}`))}
        active={t("tabs.layers")}
      />
      <div className="border-b border-edge">
        <MockSectionHeader title={t("pages")} />
        <div className="flex flex-col gap-px px-2 pb-2">
          {FEATURE_PAGES.map((page, index) => (
            <span
              key={page}
              className={cn(
                "flex h-7 items-center rounded-md px-2 text-xs",
                index === 0 && "bg-selected",
              )}
            >
              {t(`pageNames.${page}`)}
            </span>
          ))}
        </div>
      </div>
      <MockSectionHeader title={t("layers")} />
      <div className="flex flex-col gap-px px-2 pb-2">
        {FEATURE_LAYERS.map((layer) => (
          <MockLayerRow
            key={layer.id}
            kind={layer.kind}
            name={t(`layerNames.${layer.name}`)}
            depth={layer.depth}
            expanded={layer.expanded}
            selected={layer.id === SELECTED_FEATURE_LAYER}
          />
        ))}
      </div>
    </IllustrationFrame>
  );
}

function ExportIllustration() {
  const t = useTranslations("editorMock");

  return (
    <IllustrationFrame>
      <div className="flex h-10 items-center justify-between border-b border-edge px-3">
        <span className="text-xs font-medium">{t("layerNames.home")}</span>
        <span className="inline-flex items-center gap-1 rounded-md bg-field px-1.5 py-0.5 text-2xs text-subtle">
          <Check className="size-3 text-brand" />
          {t("saved")}
        </span>
      </div>
      <MockExportSection />
    </IllustrationFrame>
  );
}

const FEATURES: readonly Feature[] = [
  { key: "fonts", Illustration: FontsIllustration },
  { key: "icons", Illustration: IconsIllustration },
  { key: "variables", Illustration: VariablesIllustration },
  { key: "autoLayout", Illustration: LayoutIllustration },
  { key: "layers", Illustration: LayersIllustration },
  { key: "export", Illustration: ExportIllustration },
];

const FEATURE_VALUES = {
  fonts: FONT_CATALOG.length,
  sets: ICON_CATALOGS.length,
  icons: ICON_SET_COUNT,
  logos: LOGO_SET_COUNT,
} as const;

interface FeatureCardProps {
  readonly feature: Feature;
  readonly index: number;
}

function FeatureCard({
  feature: { key, Illustration },
  index,
}: FeatureCardProps) {
  const t = useTranslations("landing.features");

  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.4, delay: index * 0.06 }}
      className="flex flex-col gap-5 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5"
    >
      <Illustration />
      <div className="px-1 pb-1">
        <h3 className="text-base font-semibold text-foreground">
          {t(`${key}Title`, FEATURE_VALUES)}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(`${key}Description`, FEATURE_VALUES)}
        </p>
      </div>
    </motion.li>
  );
}

export function HomeFeatures() {
  const t = useTranslations("landing.features");

  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-20 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
          <h2
            id="features-title"
            className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            {t("title")}
          </h2>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <FeatureCard key={feature.key} feature={feature} index={index} />
          ))}
        </ul>
      </div>
    </section>
  );
}
