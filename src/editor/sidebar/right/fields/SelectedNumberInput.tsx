import type { ReactNode } from "react";
import type { NodeProps } from "../../../core/types";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { NumberInput } from "../../primitives/NumberInput";

export type NumericPropKey = {
  [Key in keyof NodeProps]: NodeProps[Key] extends number ? Key : never;
}[keyof NodeProps];

interface SelectedNumberInputProps {
  propKey: NumericPropKey;
  label: ReactNode;
  "aria-label": string;
  min: number | null;
  max: number | null;
  step: number;
  precision: number;
}

export function SelectedNumberInput({
  propKey,
  label,
  "aria-label": ariaLabel,
  min,
  max,
  step,
  precision,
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
      precision={precision}
      unit={null}
      disabledLabel={null}
      onCommit={(next) => updateSelected({ [propKey]: next })}
    />
  );
}
