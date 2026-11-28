import {
  useSelectedKind,
  useSelectedProps,
} from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { InspectorHeader } from "../right/InspectorHeader";
import { AppearanceSection } from "../right/sections/AppearanceSection";
import { DimensionsSection } from "../right/sections/DimensionsSection";
import { PositionSection } from "../right/sections/PositionSection";
import { ExportShape } from "../export-shape";
import { FillSection } from "./FillSection";
import { LayoutSection } from "./LayoutSection";
import { SectionHeader } from "./SectionHeader";
import { Separator } from "./Separator";
import { ShadowFields } from "./ShadowFields";
import { StrokeFields } from "./StrokeFields";
import { TypographySection } from "./TypographySection";

export function ShapePanel() {
  const updateSelected = useUpdateSelected();

  const kind = useSelectedKind();
  const props = useSelectedProps();

  if (kind === null) return null;

  const hasStroke = kind !== "TEXT";
  const hasStrokeDash = kind === "FRAME" || kind === "IMAGE" || kind === "DRAW";

  return (
    <>
      <InspectorHeader />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PositionSection />
        <DimensionsSection />

        {kind === "FRAME" ? (
          <div className="border-b border-edge p-3">
            <LayoutSection />
          </div>
        ) : null}

        <AppearanceSection />

        <div className="flex flex-col gap-3 p-3">
          {kind === "TEXT" ? (
            <>
              <TypographySection />
              <Separator />
            </>
          ) : null}

          <FillSection />

          {hasStroke ? (
            <>
              <Separator />
              <SectionHeader title="Stroke" />
              <StrokeFields
                values={props}
                onChange={updateSelected}
                widthStep={0.1}
                hasDash={hasStrokeDash}
              />
            </>
          ) : null}

          <Separator />

          <SectionHeader title="Shadow" />
          <ShadowFields values={props} onChange={updateSelected} />

          <Separator />
          <ExportShape />
        </div>
      </div>
    </>
  );
}
