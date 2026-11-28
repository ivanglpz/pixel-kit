import type { ReactNode } from "react";
import { Input } from "../../components/input";

interface NumberFieldProps {
  icon: ReactNode;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

export function NumberField({
  icon,
  value,
  onChange,
  min,
  max,
  step,
}: NumberFieldProps) {
  return (
    <Input.Container>
      <Input.Grid>
        <Input.IconContainer>{icon}</Input.IconContainer>
        <Input.Number
          value={value}
          onChange={onChange}
          min={min}
          max={max}
          step={step}
        />
      </Input.Grid>
    </Input.Container>
  );
}
