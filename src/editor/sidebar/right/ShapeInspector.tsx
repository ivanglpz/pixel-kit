import { useHasInstanceChildSelected } from "../../bridge/component-panel";
import { useSelectedKinds } from "../../bridge/useSelectedProps";
import { inspectorSectionsFor } from "../../utils/inspector";
import { LockedFields } from "./fields/LockedFields";
import { AppearanceSection } from "./sections/AppearanceSection";
import { ComponentSection } from "./sections/ComponentSection";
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
  const isLocked = useHasInstanceChildSelected();

  const sections = inspectorSectionsFor(kinds);

  if (kinds.length === 0) return null;

  return (
    <>
      <ComponentSection />
      <LockedFields locked={isLocked}>
        <PositionSection />
        <DimensionsSection />
        {sections.layout && <LayoutSection />}
        <AppearanceSection />
      </LockedFields>
      {sections.typography && <TypographySection />}
      <FillSection />
      {sections.stroke && <StrokeSection />}
      <LockedFields locked={isLocked}>
        <ShadowSection />
      </LockedFields>
      <ExportSection />
    </>
  );
}
