import { Hash, Type } from "lucide-react";
import { fontWeightSelect } from "../../../constants/fonts";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import { toVariableColor, withTextStyleFamily } from "../../../utils/variables";
import {
  MAX_VARIABLE_NUMBER,
  type TextStyleValue,
  type VariableValue,
} from "../../../variables";
import { ColorInput } from "../../primitives/ColorInput";
import { NumberInput } from "../../primitives/NumberInput";
import { PropertyRow } from "../../primitives/PropertyRow";
import { SelectInput } from "../../primitives/SelectInput";
import { FontFamilyPicker } from "../dialogs/FontPickerPopover";
import { useTranslations } from "next-intl";

const MIN_FONT_SIZE = 4;
const MAX_FONT_SIZE = 180;

interface VariableValueInputProps {
  readonly label: string;
  readonly value: VariableValue;
  readonly onCommit: (value: VariableValue) => void;
}

interface TextStyleInputProps {
  readonly label: string;
  readonly style: TextStyleValue;
  readonly onCommit: (style: TextStyleValue) => void;
}

function TextStyleInput({ label, style, onCommit }: TextStyleInputProps) {
  const t = useTranslations("editor.variables.chip");
  const weightSelect = fontWeightSelect([style.fontFamily], style.fontWeight);

  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <FontFamilyPicker
        family={style.fontFamily}
        onPick={(family) => onCommit(withTextStyleFamily(style, family))}
      />
      <PropertyRow>
        <SelectInput
          aria-label={t("fontWeightOf", { label })}
          value={weightSelect.value ?? style.fontWeight}
          options={weightSelect.options}
          disabled={weightSelect.isDisabled}
          onChange={(fontWeight) => onCommit({ ...style, fontWeight })}
        />
        <NumberInput
          aria-label={t("fontSizeOf", { label })}
          label={<Type />}
          value={style.fontSize}
          min={MIN_FONT_SIZE}
          max={MAX_FONT_SIZE}
          step={1}
          precision={0}
          unit={null}
          disabledLabel={null}
          onCommit={(fontSize) => onCommit({ ...style, fontSize })}
        />
      </PropertyRow>
    </div>
  );
}

function ColorValueInput({
  label,
  value,
  onCommit,
}: {
  readonly label: string;
  readonly value: string;
  readonly onCommit: (value: VariableValue) => void;
}) {
  return (
    <ColorInput
      aria-label={label}
      value={value}
      onCommit={(next) => {
        const color = toVariableColor(next);
        if (color !== null) onCommit({ kind: "color", value: color });
      }}
    />
  );
}

function NumberValueInput({
  label,
  value,
  onCommit,
}: {
  readonly label: string;
  readonly value: number;
  readonly onCommit: (value: VariableValue) => void;
}) {
  return (
    <NumberInput
      aria-label={label}
      label={<Hash />}
      value={value}
      min={0}
      max={MAX_VARIABLE_NUMBER}
      step={1}
      precision={DEFAULT_PRECISION}
      unit={null}
      disabledLabel={null}
      onCommit={(next) => onCommit({ kind: "number", value: next })}
    />
  );
}

export function VariableValueInput({
  label,
  value,
  onCommit,
}: VariableValueInputProps) {
  switch (value.kind) {
    case "color":
      return (
        <ColorValueInput
          label={label}
          value={value.value}
          onCommit={onCommit}
        />
      );
    case "number":
      return (
        <NumberValueInput
          label={label}
          value={value.value}
          onCommit={onCommit}
        />
      );
    case "textStyle":
      return (
        <TextStyleInput
          label={label}
          style={value.value}
          onCommit={(style) => onCommit({ kind: "textStyle", value: style })}
        />
      );
  }
}
