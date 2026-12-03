import { Check, Search } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useEditorVariables } from "@/editor/hooks/variables/useEditorVariables";
import { useLeftSidebarTab } from "../../../hooks/useLeftSidebarTab";
import {
  formatVariableValue,
  groupVariables,
  liveVariables,
  readVariableValue,
  splitVariableName,
  variablesOfType,
} from "../../../utils/variables";
import type { Variable, VariableType } from "../../../variables";
import { VariableGlyph } from "../../primitives/VariableGlyph";
import { useTranslations } from "next-intl";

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

type VariablePicker = Readonly<ReturnType<typeof useVariablePicker>>;

interface PickerPartProps {
  readonly type: VariableType;
  readonly picker: VariablePicker;
  readonly listId: string;
  readonly currentId: string | null;
  readonly onPick: (variableId: string) => void;
}

interface PickerSearchProps {
  readonly type: VariableType;
  readonly picker: VariablePicker;
  readonly listId: string;
  readonly onPick: (variableId: string) => void;
}

interface PickerOptionProps {
  readonly entry: PickerEntry;
  readonly type: VariableType;
  readonly listId: string;
  readonly isActive: boolean;
  readonly isCurrent: boolean;
  readonly onHover: () => void;
  readonly onPick: (variableId: string) => void;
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

function useVariablePicker(props: VariablePickerListProps) {
  const { openVariablesDialog } = useLeftSidebarTab();
  const { collection } = useEditorVariables();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const { type, onClose } = props;

  const ofType = variablesOfType(liveVariables(collection), type);
  const entries = toEntries(ofType, type, query);
  const clampedIndex = Math.min(activeIndex, entries.length - 1);

  const handleManage = () => {
    openVariablesDialog(type);
    onClose();
  };

  const handleQueryChange = (next: string) => {
    setQuery(next);
    setActiveIndex(0);
  };

  return {
    query,
    entries,
    hasOfType: ofType.length > 0,
    clampedIndex,
    active: entries.at(clampedIndex) ?? null,
    setActiveIndex,
    handleManage,
    handleQueryChange,
  };
}

function handlePickerKey(
  event: KeyboardEvent<HTMLInputElement>,
  picker: VariablePicker,
  onPick: (variableId: string) => void,
) {
  const { entries, clampedIndex, active, setActiveIndex } = picker;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const delta = event.key === "ArrowDown" ? 1 : -1;
    setActiveIndex(nextIndex(clampedIndex, delta, entries.length));
    return;
  }
  if (event.key === "Enter" && active !== null) {
    event.preventDefault();
    onPick(active.variable.id);
  }
}

export function VariablePickerList(props: VariablePickerListProps) {
  const t = useTranslations("editor.variables");
  const picker = useVariablePicker(props);
  const listId = useId();
  const { type, currentId, onPick } = props;

  return (
    <div className="flex flex-col">
      <PickerSearch
        type={type}
        picker={picker}
        listId={listId}
        onPick={onPick}
      />
      <PickerBody
        type={type}
        picker={picker}
        listId={listId}
        currentId={currentId}
        onPick={onPick}
      />
      <div className="border-t border-edge p-1">
        <button
          type="button"
          onClick={picker.handleManage}
          className="flex h-7 w-full items-center rounded-md px-2 text-left text-xs text-text outline-none hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          {t("manageMore")}
        </button>
      </div>
    </div>
  );
}

function PickerSearch(props: PickerSearchProps) {
  const t = useTranslations("editor.variables");
  const { type, picker, listId, onPick } = props;
  const { active } = picker;

  return (
    <div className="relative border-b border-edge p-2">
      <Search
        aria-hidden="true"
        className="absolute top-1/2 left-4 size-3.5 -translate-y-1/2 text-faint"
      />
      <Input
        type="text"
        role="combobox"
        aria-label={t(`searchOfType.${type}`)}
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={
          active === null ? undefined : toOptionId(listId, active.variable)
        }
        placeholder={t(`searchOfType.${type}`)}
        value={picker.query}
        onChange={(event) => picker.handleQueryChange(event.target.value)}
        onKeyDown={(event) => handlePickerKey(event, picker, onPick)}
        className="h-7 pl-7 text-xs md:text-xs"
      />
    </div>
  );
}

function PickerBody(props: PickerPartProps) {
  const t = useTranslations("editor.variables");
  const { collection, variables, canEdit } = useEditorVariables();
  const { type, picker } = props;

  if (variables.isPending && collection === null) {
    return <PickerNotice>{t("loading")}</PickerNotice>;
  }
  if (variables.isError && collection === null) {
    return <PickerLoadError onRetry={() => variables.refetch()} />;
  }
  if (!picker.hasOfType) {
    return (
      <PickerEmpty
        type={type}
        canEdit={canEdit}
        onManage={picker.handleManage}
      />
    );
  }
  if (picker.entries.length === 0) {
    return (
      <PickerNotice>
        {t("noMatch", { query: picker.query.trim() })}
      </PickerNotice>
    );
  }
  return <PickerOptions {...props} />;
}

function PickerNotice({ children }: { readonly children: string }) {
  return (
    <p role="status" className="px-3 py-4 text-xs break-words text-subtle">
      {children}
    </p>
  );
}

function PickerLoadError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("editor.variables");

  return (
    <div className="flex flex-col items-center gap-2 px-3 py-4 text-center">
      <p className="text-xs text-text">{t("loadError")}</p>
      <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
        {t("tryAgain")}
      </Button>
    </div>
  );
}

function PickerEmpty(props: {
  readonly type: VariableType;
  readonly canEdit: boolean;
  readonly onManage: () => void;
}) {
  const t = useTranslations("editor.variables");
  const { type, canEdit, onManage } = props;

  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 px-3 py-4 text-center"
    >
      <p className="text-xs text-subtle">{t(`emptyOfType.${type}`)}</p>
      {canEdit ? (
        <Button type="button" variant="ghost" size="sm" onClick={onManage}>
          {t("create")}
        </Button>
      ) : null}
    </div>
  );
}

function PickerOptions(props: PickerPartProps) {
  const t = useTranslations("editor.variables");
  const { type, picker, listId, currentId, onPick } = props;

  return (
    <ul
      id={listId}
      role="listbox"
      aria-label={t(`listOfType.${type}`)}
      className="max-h-64 overflow-y-auto p-1"
    >
      {picker.entries.map((entry, index) => (
        <PickerOption
          key={entry.variable.id}
          entry={entry}
          type={type}
          listId={listId}
          isActive={picker.active?.variable.id === entry.variable.id}
          isCurrent={entry.variable.id === currentId}
          onHover={() => picker.setActiveIndex(index)}
          onPick={onPick}
        />
      ))}
    </ul>
  );
}

function PickerOption(props: PickerOptionProps) {
  const { entry } = props;

  return (
    <li role="presentation">
      {entry.heading === null ? null : (
        <p
          aria-hidden="true"
          className="truncate px-2 pt-2 pb-1 text-2xs text-subtle"
        >
          {entry.heading}
        </p>
      )}
      <PickerOptionRow {...props} />
    </li>
  );
}

function usePickerValue(variable: Variable) {
  const { collection, modeId } = useEditorVariables();
  if (collection === null || modeId === null) return null;
  return readVariableValue(variable, modeId, collection.defaultModeId);
}

function PickerOptionRow(props: PickerOptionProps) {
  const value = usePickerValue(props.entry.variable);
  const { entry, type, listId, isActive, isCurrent, onHover, onPick } = props;
  const { variable } = entry;
  const { folder, leaf } = splitVariableName(variable.name);

  return (
    <div
      id={toOptionId(listId, variable)}
      role="option"
      tabIndex={-1}
      aria-selected={isCurrent}
      title={`${variable.name} · ${formatVariableValue(value)}`}
      onMouseMove={onHover}
      onClick={() => onPick(variable.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter") onPick(variable.id);
      }}
      className={cn(
        "flex h-7 cursor-default items-center gap-2 rounded-md px-2 text-xs text-text",
        folder !== null && "pl-4",
        isActive && "bg-field-hover",
      )}
    >
      <VariableGlyph type={type} value={value} />
      <span className="min-w-0 flex-1 truncate">{leaf}</span>
      {isCurrent ? (
        <Check aria-hidden="true" className="size-3.5 shrink-0 text-subtle" />
      ) : null}
    </div>
  );
}
