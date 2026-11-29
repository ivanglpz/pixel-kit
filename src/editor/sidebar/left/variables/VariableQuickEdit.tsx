import type { KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { useVariableUsageCount } from "../../../bridge/useVariableUsage";
import { useEditorVariables } from "../../../hooks/useEditorVariables";
import { useVariableActions } from "../../../hooks/useVariableActions";
import {
  defaultVariableValue,
  findVariable,
  formatVariableValue,
  readVariableValue,
  VARIABLE_TYPE_NOUNS,
} from "../../../utils/variables";
import { VariableValueInput } from "../../right/fields/VariableValueInput";

interface VariableQuickEditProps {
  readonly variableId: string;
}

function describeUsage(count: number): string {
  if (count === 0) return "Not used in this project yet";
  return count === 1
    ? "Used by 1 layer in this project"
    : `Used by ${count} layers in this project`;
}

function handleNameKeyDown(
  event: KeyboardEvent<HTMLInputElement>,
  name: string,
) {
  if (event.key === "Escape") event.currentTarget.value = name;
  if (event.key === "Enter") event.currentTarget.blur();
}

export function VariableQuickEdit({ variableId }: VariableQuickEditProps) {
  const { collection, canEdit } = useEditorVariables();
  const actions = useVariableActions();
  const usage = useVariableUsageCount(variableId);

  const variable = findVariable(collection, variableId);

  if (collection === null || variable === null || variable.deletedAt !== null) {
    return (
      <p role="status" className="text-xs text-subtle">
        This variable was deleted.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {canEdit ? (
          <Input
            key={variable.name}
            type="text"
            aria-label="Variable name"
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
          {VARIABLE_TYPE_NOUNS[variable.type]}
        </span>
      </div>
      {collection.modes.map((mode) => {
        const value =
          readVariableValue(variable, mode.id, collection.defaultModeId) ??
          defaultVariableValue(variable.type);
        return (
          <div
            key={mode.id}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-2"
          >
            <span
              title={mode.name}
              className="truncate pt-1.5 text-2xs text-subtle"
            >
              {mode.name}
            </span>
            {canEdit ? (
              <VariableValueInput
                label={`${variable.name}, ${mode.name}`}
                value={value}
                onCommit={(next) =>
                  actions.setValue(variable.id, mode.id, next)
                }
              />
            ) : (
              <p className="truncate pt-1.5 text-xs text-text tabular-nums">
                {formatVariableValue(value)}
              </p>
            )}
          </div>
        );
      })}
      <p className="text-2xs text-faint">{describeUsage(usage)}</p>
    </div>
  );
}
