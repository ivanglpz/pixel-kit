import { toast } from "sonner";
import type { VariableSubmitResult } from "@/hooks/useVariableChanges";
import {
  buildDeleteVariableOps,
  buildDuplicateVariableOps,
  buildRenameModeOps,
  buildRenameVariableOps,
  buildVariableValueOps,
  checkVariableName,
  planCreateVariable,
} from "@/editor/utils/variables";
import {
  VARIABLE_NAME_SEPARATOR,
  type Variable,
  type VariableType,
  type VariableValue,
} from "@/editor/variables";
import { useEditorVariables } from "./useEditorVariables";
import { useTranslations } from "next-intl";

export function useVariableActions() {
  const t = useTranslations("editor.variables");
  const { collection, changes } = useEditorVariables();

  const isSent = (result: VariableSubmitResult): boolean => {
    if (result.kind === "sent") return true;
    toast.error(t(`failures.${result.reason}`));
    return false;
  };

  const create = (type: VariableType, folder: string | null): string | null => {
    const plan = planCreateVariable(type, folder);
    if (!isSent(changes.submit(plan.build))) return null;
    toast.success(t("created"));
    return plan.id;
  };

  const rename = (variable: Variable, raw: string) => {
    const check = checkVariableName(collection, raw, variable.id);
    if (check.kind === "invalid") {
      toast.error(t("nameInvalid", { separator: VARIABLE_NAME_SEPARATOR }));
      return;
    }
    if (check.kind === "duplicate") {
      toast.error(t("nameDuplicate", { name: check.name }));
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
      toast.success(t("deleted"));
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
