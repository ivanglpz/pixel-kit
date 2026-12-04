import {
  MockDimensionsSection,
  MockExportSection,
  MockFillSection,
  MockInspectorHeader,
  MockLayoutSection,
  MockPositionSection,
  MockTypographySection,
} from "@/features/marketing/components/editor-mock/MockInspector";
import { type MockLayerKind } from "@/features/marketing/components/editor-mock/MockPrimitives";
import {
  heroDesign,
  selectedLayer,
  type HeroBeat,
  type HeroDesign,
  type HeroSelectable,
} from "@/features/marketing/utils/hero-script";
import { iconsWithTools } from "@/editor/ui";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

interface HeroInspectorProps {
  readonly beat: HeroBeat;
}

interface InspectorBodyProps {
  readonly design: HeroDesign;
  readonly layer: HeroSelectable;
}

const BODY_FONT = "Inter";

const BODY_SIZE = "14";

const LAYER_KINDS: Readonly<Record<HeroSelectable, MockLayerKind>> = {
  headline: "TEXT",
  intro: "TEXT",
  button: "FRAME",
  cover: "IMAGE",
};

const FILL_VARIABLES: Readonly<Record<HeroSelectable, string>> = {
  headline: "text/strong",
  intro: "text/muted",
  button: "brand/primary",
  cover: "brand/accent",
};

const ENTER = { opacity: 0, y: 6 } as const;
const SHOWN = { opacity: 1, y: 0 } as const;
const ENTER_TRANSITION = { duration: 0.28, ease: "easeOut" } as const;

function fillHex(design: HeroDesign, layer: HeroSelectable): string {
  const { theme } = design;
  if (layer === "headline") return theme.text;
  if (layer === "intro") return theme.muted;
  if (layer === "button") return theme.primary;
  return theme.accent;
}

function InspectorBody({ design, layer }: InspectorBodyProps) {
  const t = useTranslations("editorMock");
  const box = design.boxes[layer];
  const weights = {
    regular: t("weightRegular"),
    medium: t("weightMedium"),
    bold: t("weightBold"),
  } as const;

  return (
    <>
      <MockPositionSection x={box.x} y={box.y} />
      <MockDimensionsSection w={box.w} h={box.h} />
      {layer === "headline" && (
        <MockTypographySection
          family={design.theme.font}
          weight={weights[design.headlineWeight]}
          size={design.headlineSize}
        />
      )}
      {layer === "intro" && (
        <MockTypographySection
          family={BODY_FONT}
          weight={weights.regular}
          size={BODY_SIZE}
        />
      )}
      {layer === "button" && (
        <MockLayoutSection gap={design.gap} padding={design.padding} />
      )}
      <MockFillSection
        hex={fillHex(design, layer)}
        variable={FILL_VARIABLES[layer]}
      />
      <MockExportSection />
    </>
  );
}

export function HeroInspector({ beat }: HeroInspectorProps) {
  const tMock = useTranslations("landing.mock");
  const design = heroDesign(beat.design);
  const layer = selectedLayer(beat);

  return (
    <div className="flex min-h-0 flex-col overflow-hidden border-l border-edge bg-panel max-lg:hidden">
      <motion.div
        key={`${design.id}-${layer}`}
        initial={ENTER}
        animate={SHOWN}
        transition={ENTER_TRANSITION}
        className="flex min-h-0 flex-col"
      >
        <MockInspectorHeader
          name={tMock(`designs.${design.id}.layers.${layer}`)}
          icon={iconsWithTools[LAYER_KINDS[layer]]}
        />
        <InspectorBody design={design} layer={layer} />
      </motion.div>
    </div>
  );
}
