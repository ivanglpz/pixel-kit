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
import { InlineRenameInput } from "../../../components/InlineRenameInput";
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

export function VariableRow({
  variable,
  leaf,
  isNested,
  context,
}: VariableRowProps) {
  const t = useTranslations("editor.variables.menu");
  const bind = useBindVariable();
  const { copy } = useCopyToClipboard();
  const selectedCount = useSelectedCount();
  const [isEditing, setIsEditing] = useState(false);
  const [pending, setPending] = useState<PendingAction>(null);

  const value = context.valueOf(variable);
  const formatted = formatVariableValue(value);
  const naturalProp = NATURAL_BINDABLE_PROP[variable.type];
  const isBound = context.boundIds.includes(variable.id);
  const isRenaming = context.renamingId === variable.id;
  const entries: readonly MenuEntry[] = context.canEdit
    ? [
        {
          id: "edit",
          label: t("edit"),
          isDestructive: false,
          onSelect: () => setPending("edit"),
        },
        {
          id: "rename",
          label: t("rename"),
          isDestructive: false,
          onSelect: () => setPending("rename"),
        },
        {
          id: "duplicate",
          label: t("duplicate"),
          isDestructive: false,
          onSelect: () => context.onDuplicate(variable),
        },
        {
          id: "delete",
          label: t("delete"),
          isDestructive: true,
          onSelect: () => context.onDelete(variable),
        },
      ]
    : [
        {
          id: "copy",
          label: t("copyName"),
          isDestructive: false,
          onSelect: () => copy(variable.name, t("nameCopied")),
        },
      ];

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!context.canEdit || selectedCount === 0 || naturalProp === null) return;
    event.preventDefault();
    bind(naturalProp, variable.id);
  };

  const handleDoubleClick = () => {
    if (!context.canEdit) return;
    setIsEditing(false);
    context.onRenameStart(variable.id);
  };

  const handleMenuCloseAutoFocus = (event: Event) => {
    if (pending === null) return;
    event.preventDefault();
    if (pending === "edit") setIsEditing(true);
    if (pending === "rename") context.onRenameStart(variable.id);
    setPending(null);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <li className="group relative">
          {isRenaming ? (
            <div
              className={cn(
                "flex h-7 items-center gap-2 rounded-md px-3",
                isNested && "pl-6",
              )}
            >
              <VariableGlyph type={variable.type} value={value} />
              <InlineRenameInput
                label={variable.name}
                ariaLabel={t("nameLabel")}
                onCommit={(name) => context.onRename(variable, name)}
                onClose={context.onRenameEnd}
              />
            </div>
          ) : (
            <Popover open={isEditing} onOpenChange={setIsEditing}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title={`${variable.name} · ${formatted}`}
                  onClick={handleClick}
                  onDoubleClick={handleDoubleClick}
                  className={cn(
                    "flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-3 pr-8 text-left text-xs outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
                    isNested && "pl-6",
                    isBound && "bg-selected hover:bg-selected",
                  )}
                >
                  <VariableGlyph type={variable.type} value={value} />
                  <span className="min-w-0 flex-1 truncate text-text">
                    {leaf}
                  </span>
                  <span className="max-w-[45%] shrink-0 truncate text-2xs text-subtle tabular-nums">
                    {formatted}
                  </span>
                </button>
              </PopoverTrigger>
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
            </Popover>
          )}
          {isRenaming ? null : (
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
                onCloseAutoFocus={handleMenuCloseAutoFocus}
              >
                <MenuEntries entries={entries} kind="dropdown" />
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </li>
      </ContextMenuTrigger>
      <ContextMenuContent
        className="w-44"
        onCloseAutoFocus={handleMenuCloseAutoFocus}
      >
        <MenuEntries entries={entries} kind="context" />
      </ContextMenuContent>
    </ContextMenu>
  );
}
