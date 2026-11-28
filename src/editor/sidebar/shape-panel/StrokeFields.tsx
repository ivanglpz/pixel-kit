import { Brush, PenTool, Ruler, SquareDashed } from "lucide-react";
import { constants } from "../../constants/color";
import type { DrawConfig, NodeProps } from "../../core/types";
import { AxisLabel } from "./AxisLabel";
import { ColorField } from "./ColorField";
import { IconToggleButton } from "./IconToggleButton";
import { NumberField } from "./NumberField";
import { commonStyles } from "./styles";

type StrokeValues = Pick<
  DrawConfig,
  "strokeColor" | "strokeWidth" | "lineCap" | "lineJoin" | "dash"
>;

interface StrokeFieldsProps {
  values: StrokeValues;
  onChange: (patch: Partial<NodeProps>) => void;
  widthStep: number;
  hasDash: boolean;
}

export function StrokeFields({
  values,
  onChange,
  widthStep,
  hasDash,
}: StrokeFieldsProps) {
  const isRound = values.lineJoin === "round" && values.lineCap === "round";
  const isPen = values.lineJoin === "miter" && values.lineCap === "round";
  const isRuler = values.lineJoin === "miter" && values.lineCap === "butt";

  return (
    <section className={commonStyles.container}>
      <ColorField
        id="pixel-kit-strokeColor"
        value={values.strokeColor}
        onChange={(strokeColor) => onChange({ strokeColor })}
      />
      <div className={commonStyles.twoColumnGrid}>
        <NumberField
          icon={<AxisLabel text="W" />}
          value={values.strokeWidth}
          onChange={(strokeWidth) => onChange({ strokeWidth })}
          min={0}
          max={9999}
          step={widthStep}
        />
        <div className="items-end grid grid-cols-3">
          <IconToggleButton
            icon={Brush}
            label="Round stroke"
            isActive={isRound}
            onClick={() => onChange({ lineJoin: "round", lineCap: "round" })}
          />
          <IconToggleButton
            icon={PenTool}
            label="Pen stroke"
            isActive={isPen}
            onClick={() => onChange({ lineJoin: "miter", lineCap: "round" })}
          />
          <IconToggleButton
            icon={Ruler}
            label="Flat stroke"
            isActive={isRuler}
            onClick={() => onChange({ lineJoin: "miter", lineCap: "butt" })}
          />
        </div>
      </div>
      {hasDash ? (
        <NumberField
          icon={<SquareDashed size={constants.icon.size} />}
          value={values.dash}
          onChange={(dash) => onChange({ dash })}
          min={0}
          step={1}
        />
      ) : null}
    </section>
  );
}
