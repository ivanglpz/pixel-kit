import { Blend, Droplet } from "lucide-react";
import { MIXED, type MaybeMixed } from "../../../bridge/selectors";
import type { DrawConfig, NodeProps } from "../../../core/types";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import { ColorInput } from "../../primitives/ColorInput";
import { NumberInput } from "../../primitives/NumberInput";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";

type ShadowKey =
  | "shadowColor"
  | "shadowBlur"
  | "shadowOffsetX"
  | "shadowOffsetY"
  | "shadowOpacity";

export type ShadowValues = {
  readonly [Key in ShadowKey]: MaybeMixed<DrawConfig[Key]>;
};

interface ShadowFieldsProps {
  values: ShadowValues;
  onChange: (patch: Partial<NodeProps>) => void;
}

const MAX_BLUR = 9999;

export function ShadowFields({ values, onChange }: ShadowFieldsProps) {
  const { shadowOpacity } = values;

  return (
    <PropertySection title="Shadow">
      <ColorInput
        aria-label="Shadow color"
        value={values.shadowColor}
        onCommit={(shadowColor) => onChange({ shadowColor })}
      />
      <PropertyRow>
        <NumberInput
          aria-label="Shadow X offset"
          label="X"
          value={values.shadowOffsetX}
          min={null}
          max={null}
          step={1}
          precision={DEFAULT_PRECISION}
          unit={null}
          disabledLabel={null}
          onCommit={(shadowOffsetX) => onChange({ shadowOffsetX })}
        />
        <NumberInput
          aria-label="Shadow Y offset"
          label="Y"
          value={values.shadowOffsetY}
          min={null}
          max={null}
          step={1}
          precision={DEFAULT_PRECISION}
          unit={null}
          disabledLabel={null}
          onCommit={(shadowOffsetY) => onChange({ shadowOffsetY })}
        />
      </PropertyRow>
      <PropertyRow>
        <NumberInput
          aria-label="Shadow blur"
          label={<Droplet />}
          value={values.shadowBlur}
          min={0}
          max={MAX_BLUR}
          step={1}
          precision={DEFAULT_PRECISION}
          unit={null}
          disabledLabel={null}
          onCommit={(shadowBlur) => onChange({ shadowBlur })}
        />
        <NumberInput
          aria-label="Shadow opacity"
          label={<Blend />}
          value={shadowOpacity === MIXED ? MIXED : shadowOpacity * 100}
          min={0}
          max={100}
          step={1}
          precision={0}
          unit="%"
          disabledLabel={null}
          onCommit={(percent) => onChange({ shadowOpacity: percent / 100 })}
        />
      </PropertyRow>
    </PropertySection>
  );
}
