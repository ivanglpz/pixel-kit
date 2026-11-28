import type { ReactNode } from "react";
import type { NodeProps } from "../../../core/types";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import { NumberInput } from "../../primitives/NumberInput";

type NumericPropKey = {
  [Key in keyof NodeProps]: NodeProps[Key] extends number ? Key : never;
}[keyof NodeProps];

interface SelectedNumberInputProps {
  propKey: NumericPropKey;
  label: ReactNode;
  "aria-label": string;
  min: number | null;
  max: number | null;
  step: number;
}

export function SelectedNumberInput({
  propKey,
  label,
  "aria-label": ariaLabel,
  min,
  max,
  step,
}: SelectedNumberInputProps) {
  const updateSelected = useUpdateSelected();

  const value = useSelectedValue(propKey);

  return (
    <NumberInput
      aria-label={ariaLabel}
      label={label}
      value={value}
      min={min}
      max={max}
      step={step}
      precision={DEFAULT_PRECISION}
      unit={null}
      onCommit={(next) => updateSelected({ [propKey]: next })}
    />
  );
}
