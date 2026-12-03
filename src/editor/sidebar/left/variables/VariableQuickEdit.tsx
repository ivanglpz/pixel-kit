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
import { VariableValueInput } from "../../right/fields/VariableValueInput";
import { useTranslations } from "next-intl";
import type { Variable, VariableMode, VariableValue } from "@/editor/variables";

interface VariableQuickEditProps {
  readonly variableId: string;
}

function handleNameKeyDown(
  event: KeyboardEvent<HTMLInputElement>,
  name: string,
) {
  if (event.key === "Escape")
    Object.assign(event.currentTarget, { value: name });
  if (event.key === "Enter") event.currentTarget.blur();
}

interface NameRowProps {
  readonly variable: Variable;
  readonly canEdit: boolean;
  readonly onRename: (variable: Variable, name: string) => void;
}

function NameRow({ variable, canEdit, onRename }: NameRowProps) {
  const t = useTranslations("editor.variables");
  return (
    <div className="flex items-center gap-2">
      {canEdit ? (
        <Input
          key={variable.name}
          type="text"
          aria-label={t("nameLabel")}
          defaultValue={variable.name}
          onBlur={(event) => onRename(variable, event.target.value)}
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

interface ModeRowProps {
  readonly variable: Variable;
  readonly mode: VariableMode;
  readonly defaultModeId: string;
  readonly canEdit: boolean;
  readonly onSetValue: (
    variableId: string,
    modeId: string,
    next: VariableValue,
  ) => void;
}

function ModeRow({
  variable,
  mode,
  defaultModeId,
  canEdit,
  onSetValue,
}: ModeRowProps) {
  const t = useTranslations("editor.variables");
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
          onCommit={(next) => onSetValue(variable.id, mode.id, next)}
        />
      ) : (
        <p className="truncate pt-1.5 text-xs text-text tabular-nums">
          {formatVariableValue(value)}
        </p>
      )}
    </div>
  );
}

export function VariableQuickEdit({ variableId }: VariableQuickEditProps) {
  const t = useTranslations("editor.variables");
  const { collection, canEdit } = useEditorVariables();
  const actions = useVariableActions();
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
      <NameRow
        variable={variable}
        canEdit={canEdit}
        onRename={actions.rename}
      />
      {collection.modes.map((mode) => (
        <ModeRow
          key={mode.id}
          variable={variable}
          mode={mode}
          defaultModeId={collection.defaultModeId}
          canEdit={canEdit}
          onSetValue={actions.setValue}
        />
      ))}
      <p className="text-2xs text-faint">{t("usage", { count: usage })}</p>
    </div>
  );
}
