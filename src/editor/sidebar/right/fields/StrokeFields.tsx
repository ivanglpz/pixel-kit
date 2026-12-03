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
import { useTranslations } from "next-intl";

const STROKE_TARGETS = ["strokeColor"] as const;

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
  readonly values: StrokeValues;
  readonly onChange: (patch: Partial<NodeProps>) => void;
  readonly widthStep: number;
  readonly hasDash: boolean;
  readonly canBindColor: boolean;
}

const MAX_STROKE = 9999;
const STYLE_OPTIONS = [
  { value: "round", icon: <Brush /> },
  { value: "pen", icon: <PenTool /> },
  { value: "flat", icon: <Ruler /> },
] as const;

function resolveStrokeStyle(values: StrokeValues): StrokeStyle | null {
  if (values.lineJoin === MIXED || values.lineCap === MIXED) return null;
  return strokeStyleOf(values.lineJoin, values.lineCap);
}

export function StrokeFields(props: StrokeFieldsProps) {
  const t = useTranslations("editor.inspector");
  const { values, onChange, canBindColor, hasDash } = props;

  return (
    <PropertySection
      title={t("stroke")}
      actions={
        canBindColor ? <ApplyVariableButton targets={STROKE_TARGETS} /> : null
      }
    >
      <StrokeColorField {...props} />
      <StrokeWidthRow {...props} />
      {hasDash ? (
        <PropertyRow>
          <NumberInput
            aria-label={t("strokeDash")}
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

function StrokeColorField({
  values,
  onChange,
  canBindColor,
}: StrokeFieldsProps) {
  const tProps = useTranslations("editor.props");
  const colorInput = (
    <ColorInput
      aria-label={tProps("strokeColor")}
      value={values.strokeColor}
      onCommit={(strokeColor) => onChange({ strokeColor })}
    />
  );

  if (!canBindColor) return colorInput;
  return (
    <VariableBoundField prop="strokeColor">{colorInput}</VariableBoundField>
  );
}

function StrokeWidthRow({ values, onChange, widthStep }: StrokeFieldsProps) {
  const t = useTranslations("editor.inspector");
  const styleOptions = STYLE_OPTIONS.map((option) => ({
    ...option,
    label: t(`strokeStyles.${option.value}`),
  }));

  return (
    <PropertyRow>
      <NumberInput
        aria-label={t("strokeWidth")}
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
        aria-label={t("strokeStyle")}
        value={resolveStrokeStyle(values)}
        options={styleOptions}
        onChange={(style) => onChange(strokeCapsOf(style))}
      />
    </PropertyRow>
  );
}
