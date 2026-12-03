import { MoreHorizontal } from "lucide-react";
import { Fragment, useState, type MouseEvent } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { cn } from "@/lib/utils";
import { useBindVariable } from "../../../bridge/useBindVariable";
import { useSelectedCount } from "../../../bridge/useSelectedProps";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import {
  formatVariableValue,
  NATURAL_BINDABLE_PROP,
} from "../../../utils/variables";
import type { Variable, VariableValue } from "../../../variables";
import { VariableGlyph } from "../../primitives/VariableGlyph";
import { VariableQuickEdit } from "./VariableQuickEdit";
import { useTranslations } from "next-intl";

export interface VariableRowContext {
  readonly canEdit: boolean;
  readonly boundIds: readonly string[];
  readonly renamingId: string | null;
  readonly valueOf: (variable: Variable) => VariableValue | null;
  readonly onRename: (variable: Variable, name: string) => void;
  readonly onRenameStart: (variableId: string) => void;
  readonly onRenameEnd: () => void;
  readonly onDuplicate: (variable: Variable) => void;
  readonly onDelete: (variable: Variable) => void;
}

interface VariableRowProps {
  readonly variable: Variable;
  readonly leaf: string;
  readonly isNested: boolean;
  readonly context: VariableRowContext;
}

type PendingAction = "edit" | "rename" | null;

interface VariableRowButtonProps extends VariableRowProps {
  readonly isEditing: boolean;
  readonly onEditingChange: (isEditing: boolean) => void;
}

interface VariableRowActionsProps {
  readonly variable: Variable;
  readonly entries: readonly MenuEntry[];
  readonly onCloseAutoFocus: (event: Event) => void;
}

interface MenuEntry {
  readonly id: string;
  readonly label: string;
  readonly isDestructive: boolean;
  readonly onSelect: () => void;
}

function MenuEntries({
  entries,
  kind,
}: {
  readonly entries: readonly MenuEntry[];
  readonly kind: "context" | "dropdown";
}) {
  const Item = kind === "context" ? ContextMenuItem : DropdownMenuItem;
  const Separator =
    kind === "context" ? ContextMenuSeparator : DropdownMenuSeparator;

  return entries.map((entry) => (
    <Fragment key={entry.id}>
      {entry.isDestructive ? <Separator /> : null}
      <Item
        variant={entry.isDestructive ? "destructive" : "default"}
        className="text-xs"
        onSelect={entry.onSelect}
      >
        {entry.label}
      </Item>
    </Fragment>
  ));
}

function menuEntry(
  id: string,
  label: string,
  onSelect: () => void,
  isDestructive = false,
): MenuEntry {
  return { id, label, isDestructive, onSelect };
}

function variableButtonClass(isNested: boolean, isBound: boolean) {
  return cn(
    "flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-3 pr-8 text-left text-xs outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
    isNested && "pl-6",
    isBound && "bg-selected hover:bg-selected",
  );
}

function useVariableMenuEntries(
  variable: Variable,
  context: VariableRowContext,
  setPending: (action: PendingAction) => void,
): readonly MenuEntry[] {
  const t = useTranslations("editor.variables.menu");
  const { copy } = useCopyToClipboard();

  if (!context.canEdit) {
    return [
      menuEntry("copy", t("copyName"), () =>
        copy(variable.name, t("nameCopied")),
      ),
    ];
  }

  return [
    menuEntry("edit", t("edit"), () => setPending("edit")),
    menuEntry("rename", t("rename"), () => setPending("rename")),
    menuEntry("duplicate", t("duplicate"), () => context.onDuplicate(variable)),
    menuEntry("delete", t("delete"), () => context.onDelete(variable), true),
  ];
}

function useVariableRowMenu(variable: Variable, context: VariableRowContext) {
  const [isEditing, setIsEditing] = useState(false);
  const [pending, setPending] = useState<PendingAction>(null);
  const entries = useVariableMenuEntries(variable, context, setPending);

  const handleCloseAutoFocus = (event: Event) => {
    if (pending === null) return;
    event.preventDefault();
    if (pending === "edit") setIsEditing(true);
    if (pending === "rename") context.onRenameStart(variable.id);
    setPending(null);
  };

  return { entries, isEditing, setIsEditing, handleCloseAutoFocus };
}

function useVariableBindClick(variable: Variable, canEdit: boolean) {
  const bind = useBindVariable();
  const selectedCount = useSelectedCount();
  const naturalProp = NATURAL_BINDABLE_PROP[variable.type];

  return (event: MouseEvent<HTMLButtonElement>) => {
    if (!canEdit || selectedCount === 0 || naturalProp === null) return;
    event.preventDefault();
    bind(naturalProp, variable.id);
  };
}

export function VariableRow(props: VariableRowProps) {
  const menu = useVariableRowMenu(props.variable, props.context);
  const { variable, context } = props;

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <li className="group relative">
          {context.renamingId === variable.id ? (
            <VariableRenameRow {...props} />
          ) : (
            <>
              <VariableRowButton
                {...props}
                isEditing={menu.isEditing}
                onEditingChange={menu.setIsEditing}
              />
              <VariableRowActions
                variable={variable}
                entries={menu.entries}
                onCloseAutoFocus={menu.handleCloseAutoFocus}
              />
            </>
          )}
        </li>
      </ContextMenuTrigger>
      <ContextMenuContent
        className="w-44"
        onCloseAutoFocus={menu.handleCloseAutoFocus}
      >
        <MenuEntries entries={menu.entries} kind="context" />
      </ContextMenuContent>
    </ContextMenu>
  );
}

function VariableRenameRow({ variable, isNested, context }: VariableRowProps) {
  const t = useTranslations("editor.variables.menu");

  return (
    <div
      className={cn(
        "flex h-7 items-center gap-2 rounded-md px-3",
        isNested && "pl-6",
      )}
    >
      <VariableGlyph type={variable.type} value={context.valueOf(variable)} />
      <InlineRenameInput
        label={variable.name}
        ariaLabel={t("nameLabel")}
        onCommit={(name) => context.onRename(variable, name)}
        onClose={context.onRenameEnd}
      />
    </div>
  );
}

function VariableRowButton(props: VariableRowButtonProps) {
  const handleClick = useVariableBindClick(
    props.variable,
    props.context.canEdit,
  );
  const { variable, leaf, isNested, context } = props;
  const value = context.valueOf(variable);
  const isBound = context.boundIds.includes(variable.id);

  const handleDoubleClick = () => {
    if (!context.canEdit) return;
    props.onEditingChange(false);
    context.onRenameStart(variable.id);
  };

  return (
    <Popover open={props.isEditing} onOpenChange={props.onEditingChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={`${variable.name} · ${formatVariableValue(value)}`}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
          className={variableButtonClass(isNested, isBound)}
        >
          <VariableRowFace variable={variable} leaf={leaf} value={value} />
        </button>
      </PopoverTrigger>
      <VariableEditPopover variable={variable} />
    </Popover>
  );
}

function VariableRowFace({
  variable,
  leaf,
  value,
}: {
  readonly variable: Variable;
  readonly leaf: string;
  readonly value: VariableValue | null;
}) {
  return (
    <>
      <VariableGlyph type={variable.type} value={value} />
      <span className="min-w-0 flex-1 truncate text-text">{leaf}</span>
      <span className="max-w-[45%] shrink-0 truncate text-2xs text-subtle tabular-nums">
        {formatVariableValue(value)}
      </span>
    </>
  );
}

function VariableEditPopover({ variable }: { readonly variable: Variable }) {
  const t = useTranslations("editor.variables.menu");

  return (
    <PopoverContent
      aria-label={t("editNamed", { name: variable.name })}
      side="right"
      align="start"
      sideOffset={8}
      collisionPadding={16}
      className="w-64 p-3"
    >
      <VariableQuickEdit variableId={variable.id} />
    </PopoverContent>
  );
}

function VariableRowActions(props: VariableRowActionsProps) {
  const t = useTranslations("editor.variables.menu");
  const { variable, entries, onCloseAutoFocus } = props;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          aria-label={t("moreActions", { name: variable.name })}
          size="icon-xs"
          className="absolute top-1/2 right-1 -translate-y-1/2 bg-panel/90 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <MoreHorizontal aria-hidden="true" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-44"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <MenuEntries entries={entries} kind="dropdown" />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
