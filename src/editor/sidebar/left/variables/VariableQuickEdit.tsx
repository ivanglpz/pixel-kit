import type { KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { useVariableUsageCount } from "../../../bridge/useVariableUsage";
import { useEditorVariables } from "@/editor/hooks/variables/useEditorVariables";
import { useVariableActions } from "@/editor/hooks/variables/useVariableActions";
import {
  defaultVariableValue,
  findVariable,
  formatVariableValue,
  readVariableValue,
} from "../../../utils/variables";
import type { Variable, VariableMode } from "../../../variables";
import { VariableValueInput } from "../../right/fields/VariableValueInput";
import { useTranslations } from "next-intl";

interface VariableQuickEditProps {
  readonly variableId: string;
}

function handleNameKeyDown(
  event: KeyboardEvent<HTMLInputElement>,
  name: string,
) {
  if (event.key === "Escape") Object.assign(event.currentTarget, { value: name });
  if (event.key === "Enter") event.currentTarget.blur();
}

interface VariableNameRowProps {
  readonly variable: Variable;
  readonly canEdit: boolean;
}

interface VariableModeValueRowProps extends VariableNameRowProps {
  readonly mode: VariableMode;
  readonly defaultModeId: string;
}

export function VariableQuickEdit({ variableId }: VariableQuickEditProps) {
  const t = useTranslations("editor.variables");
  const { collection, canEdit } = useEditorVariables();
  const usage = useVariableUsageCount(variableId);

  const variable = findVariable(collection, variableId);

  if (collection === null || variable === null || variable.deletedAt !== null) {
    return (
      <p role="status" className="text-xs text-subtle">
        {t("wasDeleted")}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <VariableNameRow variable={variable} canEdit={canEdit} />
      {collection.modes.map((mode) => (
        <VariableModeValueRow
          key={mode.id}
          variable={variable}
          canEdit={canEdit}
          mode={mode}
          defaultModeId={collection.defaultModeId}
        />
      ))}
      <p className="text-2xs text-faint">{t("usage", { count: usage })}</p>
    </div>
  );
}

function VariableNameRow({ variable, canEdit }: VariableNameRowProps) {
  const t = useTranslations("editor.variables");
  const actions = useVariableActions();

  return (
    <div className="flex items-center gap-2">
      {canEdit ? (
        <Input
          key={variable.name}
          type="text"
          aria-label={t("nameLabel")}
          defaultValue={variable.name}
          onBlur={(event) => actions.rename(variable, event.target.value)}
          onKeyDown={(event) => handleNameKeyDown(event, variable.name)}
          className="h-7 min-w-0 flex-1 text-xs md:text-xs"
        />
      ) : (
        <p
          title={variable.name}
          className="min-w-0 flex-1 truncate text-xs font-medium text-text"
        >
          {variable.name}
        </p>
      )}
      <span className="shrink-0 rounded-sm bg-field px-1.5 py-0.5 text-2xs text-subtle capitalize">
        {t(`type.${variable.type}`)}
      </span>
    </div>
  );
}

function VariableModeValueRow(props: VariableModeValueRowProps) {
  const t = useTranslations("editor.variables");
  const actions = useVariableActions();
  const { variable, canEdit, mode, defaultModeId } = props;
  const value =
    readVariableValue(variable, mode.id, defaultModeId) ??
    defaultVariableValue(variable.type);

  return (
    <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-2">
      <span title={mode.name} className="truncate pt-1.5 text-2xs text-subtle">
        {mode.name}
      </span>
      {canEdit ? (
        <VariableValueInput
          label={t("valueLabel", { name: variable.name, mode: mode.name })}
          value={value}
          onCommit={(next) => actions.setValue(variable.id, mode.id, next)}
        />
      ) : (
        <p className="truncate pt-1.5 text-xs text-text tabular-nums">
          {formatVariableValue(value)}
        </p>
      )}
    </div>
  );
}
