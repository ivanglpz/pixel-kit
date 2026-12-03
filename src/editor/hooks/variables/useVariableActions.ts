import { toast } from "sonner";
import type { VariableSubmitResult } from "@/features/variables";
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

type Collection = ReturnType<typeof useEditorVariables>["collection"];

function useSubmitNotifier() {
  const t = useTranslations("editor.variables");
  return (result: VariableSubmitResult): boolean => {
    if (result.kind === "sent") return true;
    toast.error(t(`failures.${result.reason}`));
    return false;
  };
}

function useValidName(collection: Collection) {
  const t = useTranslations("editor.variables");
  return (variable: Variable, raw: string): string | null => {
    const check = checkVariableName(collection, raw, variable.id);
    if (check.kind === "invalid") {
      toast.error(t("nameInvalid", { separator: VARIABLE_NAME_SEPARATOR }));
      return null;
    }
    if (check.kind === "duplicate") {
      toast.error(t("nameDuplicate", { name: check.name }));
      return null;
    }
    return check.name === variable.name ? null : check.name;
  };
}

export function useVariableActions() {
  const t = useTranslations("editor.variables");
  const { collection, changes } = useEditorVariables();
  const isSent = useSubmitNotifier();
  const validName = useValidName(collection);

  const create = (type: VariableType, folder: string | null): string | null => {
    const plan = planCreateVariable(type, folder);
    if (!isSent(changes.submit(plan.build))) return null;
    toast.success(t("created"));
    return plan.id;
  };

  const rename = (variable: Variable, raw: string) => {
    const name = validName(variable, raw);
    if (name === null) return;
    isSent(changes.submit(buildRenameVariableOps(variable.id, name)));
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
