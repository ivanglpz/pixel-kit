import {
  useSelectedKind,
  useSelectedProps,
} from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { ExportShape } from "../export-shape";
import { DimensionsSection } from "./DimensionsSection";
import { FillSection } from "./FillSection";
import { LayoutSection } from "./LayoutSection";
import { PositionSection } from "./PositionSection";
import { RadiusSection } from "./RadiusSection";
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
    <div className="flex flex-col gap-3 scrollbar_container">
      <PositionSection />
      <Separator />

      <DimensionsSection />
      <Separator />

      {kind === "FRAME" ? (
        <>
          <LayoutSection />
          <Separator />
        </>
      ) : null}

      <RadiusSection />
      <Separator />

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
  );
}
