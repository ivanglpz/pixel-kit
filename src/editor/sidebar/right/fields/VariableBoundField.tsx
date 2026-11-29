import type { ReactNode } from "react";
import { useSelectedBinding } from "../../../bridge/useSelectedBindings";
import type { BindableProp } from "../../../variables";
import { VariableChip } from "./VariableChip";

interface VariableBoundFieldProps {
  readonly prop: BindableProp;
  readonly label: string;
  readonly children: ReactNode;
}

export function VariableBoundField({
  prop,
  label,
  children,
}: VariableBoundFieldProps) {
  const variableId = useSelectedBinding(prop);

  if (typeof variableId === "string") {
    return <VariableChip prop={prop} label={label} variableId={variableId} />;
  }
  return children;
}
