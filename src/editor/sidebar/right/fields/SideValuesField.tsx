import type { ReactNode } from "react";
import { Sliders } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { MIXED } from "../../../bridge/selectors";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import type { BindableProp } from "../../../variables";
import { NumberInput } from "../../primitives/NumberInput";
import {
  SelectedNumberInput,
  type NumericPropKey,
} from "./SelectedNumberInput";
import { VariableBoundField } from "./VariableBoundField";

interface SideField {
  readonly propKey: NumericPropKey & BindableProp;
  readonly label: ReactNode;
  readonly ariaLabel: string;
}

interface SideValuesFieldProps {
  modeKey: "isAllPadding" | "isAllBorderRadius";
  modeLabel: string;
  uniform: SideField;
  sides: readonly [SideField, SideField, SideField, SideField];
  min: number;
  max: number;
}

interface UniformSideInputProps {
  uniform: SideField;
  sides: SideValuesFieldProps["sides"];
  min: number;
  max: number;
}

function UniformSideInput({ uniform, sides, min, max }: UniformSideInputProps) {
  const updateSelected = useUpdateSelected();

  const value = useSelectedValue(uniform.propKey);
  const first = useSelectedValue(sides[0].propKey);
  const second = useSelectedValue(sides[1].propKey);
  const third = useSelectedValue(sides[2].propKey);
  const fourth = useSelectedValue(sides[3].propKey);

  const sidesDiffer = [second, third, fourth].some((side) => side !== first);

  return (
    <NumberInput
      aria-label={uniform.ariaLabel}
      label={uniform.label}
      value={sidesDiffer ? MIXED : value}
      min={min}
      max={max}
      step={1}
      precision={DEFAULT_PRECISION}
      unit={null}
      disabledLabel={null}
      onCommit={(next) => updateSelected({ [uniform.propKey]: next })}
    />
  );
}

export function SideValuesField({
  modeKey,
  modeLabel,
  uniform,
  sides,
  min,
  max,
}: SideValuesFieldProps) {
  const updateSelected = useUpdateSelected();

  const isIndividual = useSelectedValue(modeKey) === true;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1.75rem] gap-2">
      {isIndividual ? (
        sides.map((side) => (
          <VariableBoundField
            key={side.propKey}
            prop={side.propKey}
            label={side.ariaLabel}
          >
            <SelectedNumberInput
              propKey={side.propKey}
              label={side.label}
              aria-label={side.ariaLabel}
              min={min}
              max={max}
              step={1}
              precision={DEFAULT_PRECISION}
            />
          </VariableBoundField>
        ))
      ) : (
        <div className="col-span-2">
          <VariableBoundField prop={uniform.propKey} label={uniform.ariaLabel}>
            <UniformSideInput
              uniform={uniform}
              sides={sides}
              min={min}
              max={max}
            />
          </VariableBoundField>
        </div>
      )}
      <div className="col-start-3 row-start-1">
        <IconButton
          aria-label={modeLabel}
          size="icon-sm"
          pressed={isIndividual}
          onClick={() => updateSelected({ [modeKey]: !isIndividual })}
        >
          <Sliders />
        </IconButton>
      </div>
    </div>
  );
}
