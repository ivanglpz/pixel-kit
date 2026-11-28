import { Blend, Square } from "lucide-react";
import { constants } from "../../constants/color";
import type { DrawConfig, NodeProps } from "../../core/types";
import { AxisLabel } from "./AxisLabel";
import { ColorField } from "./ColorField";
import { NumberField } from "./NumberField";
import { commonStyles } from "./styles";

type ShadowValues = Pick<
  DrawConfig,
  | "shadowColor"
  | "shadowBlur"
  | "shadowOffsetX"
  | "shadowOffsetY"
  | "shadowOpacity"
>;

interface ShadowFieldsProps {
  values: ShadowValues;
  onChange: (patch: Partial<NodeProps>) => void;
}

export function ShadowFields({ values, onChange }: ShadowFieldsProps) {
  return (
    <section className={commonStyles.container}>
      <ColorField
        id="pixel-kit-shadowColor"
        value={values.shadowColor}
        onChange={(shadowColor) => onChange({ shadowColor })}
      />
      <div className="grid flex-col gap-1.5 grid-cols-2">
        <NumberField
          icon={<AxisLabel text="X" />}
          value={values.shadowOffsetX}
          onChange={(shadowOffsetX) => onChange({ shadowOffsetX })}
          step={1}
        />
        <NumberField
          icon={<AxisLabel text="Y" />}
          value={values.shadowOffsetY}
          onChange={(shadowOffsetY) => onChange({ shadowOffsetY })}
          step={1}
        />
        <NumberField
          icon={
            <Square
              size={constants.icon.size}
              strokeWidth={constants.icon.strokeWidth}
            />
          }
          value={values.shadowBlur}
          onChange={(shadowBlur) => onChange({ shadowBlur })}
          min={0}
          step={1}
        />
        <NumberField
          icon={
            <Blend
              size={constants.icon.size}
              strokeWidth={constants.icon.strokeWidth}
            />
          }
          value={values.shadowOpacity}
          onChange={(shadowOpacity) => onChange({ shadowOpacity })}
          min={0}
          max={1}
          step={0.1}
        />
      </div>
    </section>
  );
}
