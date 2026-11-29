import { Check, Search } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useEditorVariables } from "../../../hooks/useEditorVariables";
import { useLeftSidebarTab } from "../../../hooks/useLeftSidebarTab";
import {
  formatVariableValue,
  groupVariables,
  liveVariables,
  readVariableValue,
  splitVariableName,
  VARIABLE_TYPE_NOUNS,
  variablesOfType,
} from "../../../utils/variables";
import type { Variable, VariableType } from "../../../variables";
import { VariableGlyph } from "../../primitives/VariableGlyph";

interface VariablePickerListProps {
  readonly type: VariableType;
  readonly currentId: string | null;
  readonly onPick: (variableId: string) => void;
  readonly onClose: () => void;
}

interface PickerEntry {
  readonly variable: Variable;
  readonly heading: string | null;
}

function toEntries(
  variables: readonly Variable[],
  type: VariableType,
  query: string,
): readonly PickerEntry[] {
  const group = groupVariables(variables, query).find(
    (candidate) => candidate.type === type,
  );
  if (group === undefined) return [];
  return [
    ...group.folders.flatMap((folder) =>
      folder.variables.map((variable, index) => ({
        variable,
        heading: index === 0 ? folder.folder : null,
      })),
    ),
    ...group.loose.map((variable) => ({ variable, heading: null })),
  ];
}

function toOptionId(listId: string, variable: Variable): string {
  return `${listId}-${variable.id}`;
}

function nextIndex(current: number, delta: number, count: number): number {
  if (count === 0) return 0;
  return (current + delta + count) % count;
}

export function VariablePickerList({
  type,
  currentId,
  onPick,
  onClose,
}: VariablePickerListProps) {
  const { collection, modeId, variables, canEdit } = useEditorVariables();
  const { openVariablesDialog } = useLeftSidebarTab();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listId = useId();

  const ofType = variablesOfType(liveVariables(collection), type);
  const entries = toEntries(ofType, type, query);
  const active = entries.at(Math.min(activeIndex, entries.length - 1)) ?? null;
  const noun = VARIABLE_TYPE_NOUNS[type];
  const isLoading = variables.isPending && collection === null;

  const handleManage = () => {
    openVariablesDialog(type);
    onClose();
  };

  const handleQueryChange = (next: string) => {
    setQuery(next);
    setActiveIndex(0);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex(
        nextIndex(
          Math.min(activeIndex, entries.length - 1),
          delta,
          entries.length,
        ),
      );
      return;
    }
    if (event.key === "Enter" && active !== null) {
      event.preventDefault();
      onPick(active.variable.id);
    }
  };

  const renderBody = () => {
    if (isLoading) {
      return (
        <p role="status" className="px-3 py-4 text-xs text-subtle">
          Loading variables…
        </p>
      );
    }
    if (variables.isError && collection === null) {
      return (
        <div className="flex flex-col items-center gap-2 px-3 py-4 text-center">
          <p className="text-xs text-text">
            We couldn&apos;t load the variables.
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => variables.refetch()}
          >
            Try again
          </Button>
        </div>
      );
    }
    if (ofType.length === 0) {
      return (
        <div
          role="status"
          className="flex flex-col items-center gap-2 px-3 py-4 text-center"
        >
          <p className="text-xs text-subtle">No {noun} variables yet.</p>
          {canEdit ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleManage}
            >
              Create variable
            </Button>
          ) : null}
        </div>
      );
    }
    if (entries.length === 0) {
      return (
        <p role="status" className="px-3 py-4 text-xs break-words text-subtle">
          No variables match &quot;{query.trim()}&quot;.
        </p>
      );
    }
    return (
      <ul
        id={listId}
        role="listbox"
        aria-label={`${noun} variables`}
        className="max-h-64 overflow-y-auto p-1"
      >
        {entries.map((entry, index) => {
          const value =
            collection === null || modeId === null
              ? null
              : readVariableValue(
                  entry.variable,
                  modeId,
                  collection.defaultModeId,
                );
          const isActive = active?.variable.id === entry.variable.id;
          const { folder, leaf } = splitVariableName(entry.variable.name);
          return (
            <li key={entry.variable.id} role="presentation">
              {entry.heading === null ? null : (
                <p
                  aria-hidden="true"
                  className="truncate px-2 pt-2 pb-1 text-2xs text-subtle"
                >
                  {entry.heading}
                </p>
              )}
              <div
                id={toOptionId(listId, entry.variable)}
                role="option"
                tabIndex={-1}
                aria-selected={entry.variable.id === currentId}
                title={`${entry.variable.name} · ${formatVariableValue(value)}`}
                onMouseMove={() => setActiveIndex(index)}
                onClick={() => onPick(entry.variable.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") onPick(entry.variable.id);
                }}
                className={cn(
                  "flex h-7 cursor-default items-center gap-2 rounded-md px-2 text-xs text-text",
                  folder !== null && "pl-4",
                  isActive && "bg-field-hover",
                )}
              >
                <VariableGlyph type={type} value={value} />
                <span className="min-w-0 flex-1 truncate">{leaf}</span>
                {entry.variable.id === currentId ? (
                  <Check
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-subtle"
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="flex flex-col">
      <div className="relative border-b border-edge p-2">
        <Search
          aria-hidden="true"
          className="absolute top-1/2 left-4 size-3.5 -translate-y-1/2 text-faint"
        />
        <Input
          type="text"
          role="combobox"
          aria-label={`Search ${noun} variables`}
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={
            active === null ? undefined : toOptionId(listId, active.variable)
          }
          placeholder={`Search ${noun} variables`}
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="h-7 pl-7 text-xs md:text-xs"
        />
      </div>
      {renderBody()}
      <div className="border-t border-edge p-1">
        <button
          type="button"
          onClick={handleManage}
          className="flex h-7 w-full items-center rounded-md px-2 text-left text-xs text-text outline-none hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          Manage variables…
        </button>
      </div>
    </div>
  );
}
