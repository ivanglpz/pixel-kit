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
import { useTranslations } from "next-intl";

interface SideField {
  readonly propKey: NumericPropKey & BindableProp;
  readonly label: ReactNode;
}

interface SideValuesFieldProps {
  readonly modeKey: "isAllPadding" | "isAllBorderRadius";
  readonly modeLabel: string;
  readonly uniform: SideField;
  readonly sides: readonly [SideField, SideField, SideField, SideField];
  readonly min: number;
  readonly max: number;
}

interface UniformSideInputProps {
  readonly uniform: SideField;
  readonly sides: SideValuesFieldProps["sides"];
  readonly min: number;
  readonly max: number;
}

function UniformSideInput({ uniform, sides, min, max }: UniformSideInputProps) {
  const tProps = useTranslations("editor.props");
  const updateSelected = useUpdateSelected();

  const value = useSelectedValue(uniform.propKey);
  const first = useSelectedValue(sides[0].propKey);
  const second = useSelectedValue(sides[1].propKey);
  const third = useSelectedValue(sides[2].propKey);
  const fourth = useSelectedValue(sides[3].propKey);

  const sidesDiffer = [second, third, fourth].some((side) => side !== first);

  return (
    <NumberInput
      aria-label={tProps(uniform.propKey)}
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
  const tProps = useTranslations("editor.props");
  const updateSelected = useUpdateSelected();

  const isIndividual = useSelectedValue(modeKey) === true;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1.75rem] gap-2">
      {isIndividual ? (
        sides.map((side) => (
          <VariableBoundField key={side.propKey} prop={side.propKey}>
            <SelectedNumberInput
              propKey={side.propKey}
              label={side.label}
              aria-label={tProps(side.propKey)}
              min={min}
              max={max}
              step={1}
              precision={DEFAULT_PRECISION}
            />
          </VariableBoundField>
        ))
      ) : (
        <div className="col-span-2">
          <VariableBoundField prop={uniform.propKey}>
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
