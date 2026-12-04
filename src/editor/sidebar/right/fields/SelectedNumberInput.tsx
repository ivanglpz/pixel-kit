import type { ReactNode } from "react";
import type { NodeProps } from "../../../core/types";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { NumberInput } from "../../primitives/NumberInput";

export type NumericPropKey = {
  [Key in keyof NodeProps]: NodeProps[Key] extends number ? Key : never;
}[keyof NodeProps];

interface SelectedNumberInputProps {
  readonly propKey: NumericPropKey;
  readonly label: ReactNode;
  readonly "aria-label": string;
  readonly min: number | null;
  readonly max: number | null;
  readonly step: number;
  readonly precision: number;
  readonly unit: string | null;
}

export function SelectedNumberInput({
  propKey,
  label,
  "aria-label": ariaLabel,
  min,
  max,
  step,
  precision,
  unit,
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
      unit={unit}
      disabledLabel={null}
      onCommit={(next) => updateSelected({ [propKey]: next })}
    />
  );
}
