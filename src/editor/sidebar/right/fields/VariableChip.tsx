import { TriangleAlert, Unlink2 } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { IconButton } from "@/components/ui/icon-button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useBindVariable } from "../../../bridge/useBindVariable";
import { useEditorVariables } from "@/editor/hooks/variables/useEditorVariables";
import {
  findVariable,
  formatVariableValue,
  readVariableValue,
} from "../../../utils/variables";
import {
  BINDABLE_PROP_TYPES,
  type BindableProp,
  type Variable,
  type VariableCollection,
} from "../../../variables";
import { VariableGlyph } from "../../primitives/VariableGlyph";
import { VariablePickerList } from "../dialogs/VariablePickerList";
import { useTranslations } from "next-intl";

interface VariableChipProps {
  readonly prop: BindableProp;
  readonly variableId: string;
}

type ChipTriggerProps = ComponentProps<"button"> & VariableChipProps;

function readChipValue(
  variable: Variable | null,
  collection: VariableCollection | null,
  modeId: string | null,
) {
  if (variable === null || collection === null || modeId === null) return null;
  return readVariableValue(variable, modeId, collection.defaultModeId);
}

function useChipData(variableId: string) {
  const t = useTranslations("editor.variables.chip");
  const { collection, modeId, variables } = useEditorVariables();
  const variable = findVariable(collection, variableId);
  const isLoaded = variables.data !== undefined;
  const isMissing =
    isLoaded && (variable === null || variable.deletedAt !== null);
  const value = isMissing ? null : readChipValue(variable, collection, modeId);
  const name =
    variable?.name ?? (isLoaded ? t("unknownName") : t("loadingName"));
  const title = isMissing
    ? t("missingHint")
    : `${name} · ${formatVariableValue(value)}`;

  return { isMissing, value, name, title };
}

export function VariableChip({ prop, variableId }: VariableChipProps) {
  const t = useTranslations("editor.variables.chip");
  const { canEdit } = useEditorVariables();
  const bind = useBindVariable();

  return (
    <div className="group flex h-7 min-w-0 items-center rounded-md bg-field ring-1 ring-edge ring-inset">
      <ChipPicker prop={prop} variableId={variableId} />
      {canEdit ? (
        <IconButton
          aria-label={t("detach")}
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

function ChipPicker({ prop, variableId }: VariableChipProps) {
  const t = useTranslations("editor.variables.chip");
  const bind = useBindVariable();
  const [isOpen, setIsOpen] = useState(false);

  const handlePick = (nextId: string) => {
    bind(prop, nextId);
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <ChipTrigger prop={prop} variableId={variableId} />
      </PopoverTrigger>
      <PopoverContent
        aria-label={t("choose")}
        side="left"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className="w-60 p-0"
      >
        <VariablePickerList
          type={BINDABLE_PROP_TYPES[prop]}
          currentId={variableId}
          onPick={handlePick}
          onClose={() => setIsOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

function ChipTrigger({ prop, variableId, ...rest }: ChipTriggerProps) {
  const t = useTranslations("editor.variables.chip");
  const tProps = useTranslations("editor.props");
  const { canEdit } = useEditorVariables();
  const { isMissing, value, name, title } = useChipData(variableId);

  return (
    <button
      {...rest}
      type="button"
      disabled={!canEdit}
      aria-label={t(isMissing ? "labelMissing" : "label", {
        label: tProps(prop),
        name,
      })}
      title={title}
      className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-xs outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 disabled:hover:bg-transparent motion-reduce:transition-none"
    >
      <VariableGlyph type={BINDABLE_PROP_TYPES[prop]} value={value} />
      <span className="min-w-0 flex-1 truncate text-text">{name}</span>
      {isMissing ? (
        <span className="flex shrink-0 items-center gap-1 text-2xs text-destructive">
          <TriangleAlert aria-hidden="true" className="size-3" />
          {t("missing")}
        </span>
      ) : null}
    </button>
  );
}
