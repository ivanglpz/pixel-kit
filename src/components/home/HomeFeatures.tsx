import {
  MockExportSection,
  MockLayoutSection,
} from "@/components/editor-mock/MockInspector";
import {
  MockFontPanel,
  MockIconPanel,
  MockVariablesPanel,
} from "@/components/editor-mock/MockPanels";
import {
  MockLayerRow,
  MockPanel,
  MockSectionHeader,
  MockTabs,
  type MockLayerKind,
} from "@/components/editor-mock/MockPrimitives";
import { FONT_CATALOG, ICON_CATALOGS } from "@/editor/ui";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

interface Feature {
  readonly title: string;
  readonly description: string;
  readonly Illustration: () => ReactNode;
}

interface IllustrationFrameProps {
  readonly children: ReactNode;
}

interface FeatureLayer {
  readonly id: string;
  readonly kind: MockLayerKind;
  readonly name: string;
  readonly depth: number;
  readonly expanded: boolean | null;
}

const ICON_SET_COUNT = ICON_CATALOGS.filter(
  (catalog) => catalog.group === "icons",
).length;

const LOGO_SET_COUNT = ICON_CATALOGS.filter(
  (catalog) => catalog.group === "logos",
).length;

const COPY = {
  eyebrow: "Features",
  title: "A real design editor, built for the web.",
  pages: "Pages",
  layers: "Layers",
  saved: "Saved",
} as const;

const FONT_SAMPLES = [
  "Plus Jakarta Sans",
  "Playfair Display",
  "Caveat",
  "Space Mono",
  "Bebas Neue",
  "Pixelify Sans",
] as const;

const VARIABLE_MODES = ["Light", "Dark"] as const;

const SIDEBAR_TABS = ["Layers", "Assets", "Variables"] as const;

const FEATURE_PAGES = ["Desktop", "Mobile"] as const;

const FEATURE_LAYERS: readonly FeatureLayer[] = [
  { id: "home", kind: "FRAME", name: "Home", depth: 0, expanded: true },
  { id: "header", kind: "FRAME", name: "Header", depth: 1, expanded: true },
  { id: "logo", kind: "ICON", name: "Logo", depth: 2, expanded: null },
  { id: "title", kind: "TEXT", name: "Title", depth: 2, expanded: null },
  { id: "cover", kind: "IMAGE", name: "Cover", depth: 1, expanded: null },
  { id: "sketch", kind: "DRAW", name: "Sketch", depth: 1, expanded: null },
];

const SELECTED_FEATURE_LAYER = "title";

function IllustrationFrame({ children }: IllustrationFrameProps) {
  return (
    <div
      aria-hidden="true"
      className="relative h-60 overflow-hidden rounded-xl bg-muted/50 px-6 pt-6 select-none [mask-image:linear-gradient(to_bottom,black_80%,transparent)]"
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
      <MockVariablesPanel modes={VARIABLE_MODES} activeMode="Light" />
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
  return (
    <IllustrationFrame>
      <MockTabs tabs={SIDEBAR_TABS} active="Layers" />
      <div className="border-b border-edge">
        <MockSectionHeader title={COPY.pages} />
        <div className="flex flex-col gap-px px-2 pb-2">
          {FEATURE_PAGES.map((page, index) => (
            <span
              key={page}
              className={cn(
                "flex h-7 items-center rounded-md px-2 text-xs",
                index === 0 && "bg-selected",
              )}
            >
              {page}
            </span>
          ))}
        </div>
      </div>
      <MockSectionHeader title={COPY.layers} />
      <div className="flex flex-col gap-px px-2 pb-2">
        {FEATURE_LAYERS.map((layer) => (
          <MockLayerRow
            key={layer.id}
            kind={layer.kind}
            name={layer.name}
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
  return (
    <IllustrationFrame>
      <div className="flex h-10 items-center justify-between border-b border-edge px-3">
        <span className="text-xs font-medium">Home</span>
        <span className="inline-flex items-center gap-1 rounded-md bg-field px-1.5 py-0.5 text-2xs text-subtle">
          <Check className="size-3 text-brand" />
          {COPY.saved}
        </span>
      </div>
      <MockExportSection />
    </IllustrationFrame>
  );
}

const FEATURES: readonly Feature[] = [
  {
    title: `${FONT_CATALOG.length} fonts, ready to use`,
    description:
      "Sans, serif, display, rounded, mono, handwriting and pixel fonts, each shown in its own face and loaded only when you use it.",
    Illustration: FontsIllustration,
  },
  {
    title: `${ICON_CATALOGS.length} icon and logo sets`,
    description: `${ICON_SET_COUNT} icon sets and ${LOGO_SET_COUNT} logo sets, from Lucide to Simple Icons. Search them and drop any icon on the canvas.`,
    Illustration: IconsIllustration,
  },
  {
    title: "Variables and modes",
    description:
      "Save colors, numbers and text styles as variables, then switch every layer between modes like light and dark.",
    Illustration: VariablesIllustration,
  },
  {
    title: "Auto layout",
    description:
      "Stack, space and align with direction, gap, padding and alignment that adapt as content changes.",
    Illustration: LayoutIllustration,
  },
  {
    title: "Pages and layers",
    description:
      "Split a project into pages and organize frames, text, images, icons and drawings in nested layers.",
    Illustration: LayersIllustration,
  },
  {
    title: "Autosave and export",
    description:
      "Every change saves as you go. Export any frame or layer to PNG in three sizes.",
    Illustration: ExportIllustration,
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
          {FEATURES.map(({ title, description, Illustration }, index) => (
            <motion.li
              key={title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
              className="flex flex-col gap-5 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5"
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
