import { TriangleAlert, Unlink2 } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useBindVariable } from "../../../bridge/useBindVariable";
import { useEditorVariables } from "../../../hooks/useEditorVariables";
import {
  findVariable,
  formatVariableValue,
  readVariableValue,
} from "../../../utils/variables";
import { BINDABLE_PROP_TYPES, type BindableProp } from "../../../variables";
import { VariableGlyph } from "../../primitives/VariableGlyph";
import { VariablePickerList } from "../dialogs/VariablePickerList";

const MISSING_HINT =
  "This variable was deleted. The layer keeps its last value.";
const UNKNOWN_NAME = "Unknown variable";
const LOADING_NAME = "Variable";

interface VariableChipProps {
  readonly prop: BindableProp;
  readonly label: string;
  readonly variableId: string;
}

export function VariableChip({ prop, label, variableId }: VariableChipProps) {
  const { collection, modeId, variables, canEdit } = useEditorVariables();
  const bind = useBindVariable();
  const [isOpen, setIsOpen] = useState(false);

  const type = BINDABLE_PROP_TYPES[prop];
  const variable = findVariable(collection, variableId);
  const isLoaded = variables.data !== undefined;
  const isMissing =
    isLoaded && (variable === null || variable.deletedAt !== null);
  const value =
    variable === null || collection === null || modeId === null || isMissing
      ? null
      : readVariableValue(variable, modeId, collection.defaultModeId);
  const name = variable?.name ?? (isLoaded ? UNKNOWN_NAME : LOADING_NAME);
  const title = isMissing
    ? MISSING_HINT
    : `${name} · ${formatVariableValue(value)}`;

  const handlePick = (nextId: string) => {
    bind(prop, nextId);
    setIsOpen(false);
  };

  return (
    <div className="group flex h-7 min-w-0 items-center rounded-md bg-field ring-1 ring-edge ring-inset">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={!canEdit}
            aria-label={`${label}: ${name}${isMissing ? ", missing" : ""}. Change variable`}
            title={title}
            className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-xs outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 disabled:hover:bg-transparent motion-reduce:transition-none"
          >
            <VariableGlyph type={type} value={value} />
            <span className="min-w-0 flex-1 truncate text-text">{name}</span>
            {isMissing ? (
              <span className="flex shrink-0 items-center gap-1 text-2xs text-destructive">
                <TriangleAlert aria-hidden="true" className="size-3" />
                Missing
              </span>
            ) : null}
          </button>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose variable"
          side="left"
          align="start"
          sideOffset={8}
          collisionPadding={16}
          className="w-60 p-0"
        >
          <VariablePickerList
            type={type}
            currentId={variableId}
            onPick={handlePick}
            onClose={() => setIsOpen(false)}
          />
        </PopoverContent>
      </Popover>
      {canEdit ? (
        <IconButton
          aria-label="Detach variable"
          size="icon-xs"
          className="mr-0.5 shrink-0 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          onClick={() => bind(prop, null)}
        >
          <Unlink2 aria-hidden="true" />
        </IconButton>
      ) : null}
    </div>
  );
}
