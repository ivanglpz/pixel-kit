import { Brush, Minus, PenTool, Ruler, SquareDashed } from "lucide-react";
import { MIXED, type MaybeMixed } from "../../../bridge/selectors";
import type { DrawConfig, NodeProps } from "../../../core/types";
import {
  strokeCapsOf,
  strokeStyleOf,
  type StrokeStyle,
} from "../../../utils/inspector";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import { ColorInput } from "../../primitives/ColorInput";
import { NumberInput } from "../../primitives/NumberInput";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { SegmentedControl } from "../../primitives/SegmentedControl";
import { ApplyVariableButton } from "./ApplyVariableButton";
import { VariableBoundField } from "./VariableBoundField";

const STROKE_TARGETS = [
  { prop: "strokeColor", label: "Stroke color" },
] as const;

type StrokeKey =
  | "strokeColor"
  | "strokeWidth"
  | "lineCap"
  | "lineJoin"
  | "dash";

export type StrokeValues = {
  readonly [Key in StrokeKey]: MaybeMixed<DrawConfig[Key]>;
};

interface StrokeFieldsProps {
  values: StrokeValues;
  onChange: (patch: Partial<NodeProps>) => void;
  widthStep: number;
  hasDash: boolean;
  canBindColor: boolean;
}

const MAX_STROKE = 9999;
const STYLE_OPTIONS = [
  { value: "round", label: "Round stroke", icon: <Brush /> },
  { value: "pen", label: "Pen stroke", icon: <PenTool /> },
  { value: "flat", label: "Flat stroke", icon: <Ruler /> },
] as const;

function resolveStrokeStyle(values: StrokeValues): StrokeStyle | null {
  if (values.lineJoin === MIXED || values.lineCap === MIXED) return null;
  return strokeStyleOf(values.lineJoin, values.lineCap);
}

export function StrokeFields({
  values,
  onChange,
  widthStep,
  hasDash,
  canBindColor,
}: StrokeFieldsProps) {
  const colorInput = (
    <ColorInput
      aria-label="Stroke color"
      value={values.strokeColor}
      onCommit={(strokeColor) => onChange({ strokeColor })}
    />
  );

  return (
    <PropertySection
      title="Stroke"
      actions={
        canBindColor ? <ApplyVariableButton targets={STROKE_TARGETS} /> : null
      }
    >
      {canBindColor ? (
        <VariableBoundField prop="strokeColor" label="Stroke color">
          {colorInput}
        </VariableBoundField>
      ) : (
        colorInput
      )}
      <PropertyRow>
        <NumberInput
          aria-label="Stroke width"
          label={<Minus />}
          value={values.strokeWidth}
          min={0}
          max={MAX_STROKE}
          step={widthStep}
          precision={DEFAULT_PRECISION}
          unit={null}
          disabledLabel={null}
          onCommit={(strokeWidth) => onChange({ strokeWidth })}
        />
        <SegmentedControl
          aria-label="Stroke style"
          value={resolveStrokeStyle(values)}
          options={STYLE_OPTIONS}
          onChange={(style) => onChange(strokeCapsOf(style))}
        />
      </PropertyRow>
      {hasDash ? (
        <PropertyRow>
          <NumberInput
            aria-label="Stroke dash"
            label={<SquareDashed />}
            value={values.dash}
            min={0}
            max={MAX_STROKE}
            step={1}
            precision={DEFAULT_PRECISION}
            unit={null}
            disabledLabel={null}
            onCommit={(dash) => onChange({ dash })}
          />
        </PropertyRow>
      ) : null}
    </PropertySection>
  );
}
