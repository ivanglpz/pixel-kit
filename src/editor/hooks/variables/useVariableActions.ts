import { toast } from "sonner";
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

type VariableOpsBuilder = Parameters<
  ReturnType<typeof useEditorVariables>["changes"]["submit"]
>[0];

type SubmitOps = (build: VariableOpsBuilder) => boolean;

function useSubmitOps(): SubmitOps {
  const t = useTranslations("editor.variables");
  const { changes } = useEditorVariables();

  return (build) => {
    const result = changes.submit(build);
    if (result.kind === "sent") return true;
    toast.error(t(`failures.${result.reason}`));
    return false;
  };
}

function useVariableRowActions(submitOps: SubmitOps) {
  const t = useTranslations("editor.variables");

  const duplicate = (variable: Variable) => {
    submitOps(buildDuplicateVariableOps(variable));
  };

  const remove = (variableId: string) => {
    if (submitOps(buildDeleteVariableOps(variableId))) {
      toast.success(t("deleted"));
    }
  };

  const setValue = (
    variableId: string,
    modeId: string,
    value: VariableValue,
  ) => {
    submitOps(buildVariableValueOps(variableId, modeId, value));
  };

  const renameMode = (modeId: string, raw: string) => {
    const name = raw.trim();
    if (name === "") return;
    submitOps(buildRenameModeOps(modeId, name));
  };

  return { duplicate, remove, setValue, renameMode };
}

export function useVariableActions() {
  const t = useTranslations("editor.variables");
  const { collection } = useEditorVariables();
  const submitOps = useSubmitOps();
  const rowActions = useVariableRowActions(submitOps);

  const create = (type: VariableType, folder: string | null): string | null => {
    const plan = planCreateVariable(type, folder);
    if (!submitOps(plan.build)) return null;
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
    submitOps(buildRenameVariableOps(variable.id, check.name));
  };

  return { create, rename, ...rowActions };
}
