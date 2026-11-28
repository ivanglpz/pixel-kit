import { useSelectedKinds } from "../../bridge/useSelectedProps";
import { inspectorSectionsFor } from "../../utils/inspector";
import { AppearanceSection } from "./sections/AppearanceSection";
import { DimensionsSection } from "./sections/DimensionsSection";
import { ExportSection } from "./sections/ExportSection";
import { FillSection } from "./sections/FillSection";
import { LayoutSection } from "./sections/LayoutSection";
import { PositionSection } from "./sections/PositionSection";
import { ShadowSection } from "./sections/ShadowSection";
import { StrokeSection } from "./sections/StrokeSection";
import { TypographySection } from "./sections/TypographySection";

export function ShapeInspector() {
  const kinds = useSelectedKinds();

  const sections = inspectorSectionsFor(kinds);

  if (kinds.length === 0) return null;

  return (
    <>
      <PositionSection />
      <DimensionsSection />
      {sections.layout && <LayoutSection />}
      <AppearanceSection />
      {sections.typography && <TypographySection />}
      <FillSection />
      {sections.stroke && <StrokeSection />}
      <ShadowSection />
      <ExportSection />
    </>
  );
}
