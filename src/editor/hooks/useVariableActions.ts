import { toast } from "sonner";
import type { VariableSubmitResult } from "@/hooks/useVariableChanges";
import { describeVariableChangeFailure } from "@/utils/variables";
import {
  buildDeleteVariableOps,
  buildDuplicateVariableOps,
  buildRenameModeOps,
  buildRenameVariableOps,
  buildVariableValueOps,
  checkVariableName,
  describeNameCheck,
  planCreateVariable,
} from "../utils/variables";
import type { Variable, VariableType, VariableValue } from "../variables";
import { useEditorVariables } from "./useEditorVariables";

function isSent(result: VariableSubmitResult): boolean {
  if (result.kind === "sent") return true;
  toast.error(describeVariableChangeFailure(result.reason));
  return false;
}

export function useVariableActions() {
  const { collection, changes } = useEditorVariables();

  const create = (type: VariableType, folder: string | null): string | null => {
    const plan = planCreateVariable(type, folder);
    if (!isSent(changes.submit(plan.build))) return null;
    toast.success("Variable created");
    return plan.id;
  };

  const rename = (variable: Variable, raw: string) => {
    const check = checkVariableName(collection, raw, variable.id);
    if (check.kind !== "ok") {
      toast.error(describeNameCheck(check));
      return;
    }
    if (check.name === variable.name) return;
    isSent(changes.submit(buildRenameVariableOps(variable.id, check.name)));
  };

  const duplicate = (variable: Variable) => {
    isSent(changes.submit(buildDuplicateVariableOps(variable)));
  };

  const remove = (variableId: string) => {
    if (isSent(changes.submit(buildDeleteVariableOps(variableId)))) {
      toast.success("Variable deleted");
    }
  };

  const setValue = (
    variableId: string,
    modeId: string,
    value: VariableValue,
  ) => {
    isSent(changes.submit(buildVariableValueOps(variableId, modeId, value)));
  };

  const renameMode = (modeId: string, raw: string) => {
    const name = raw.trim();
    if (name === "") return;
    isSent(changes.submit(buildRenameModeOps(modeId, name)));
  };

  return { create, rename, duplicate, remove, setValue, renameMode };
}
