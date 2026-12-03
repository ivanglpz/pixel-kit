import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import {
  defaultVariableValue,
  formatVariableValue,
  readVariableValue,
} from "../../../utils/variables";
import type {
  Variable,
  VariableCollection,
  VariableMode,
  VariableValue,
} from "../../../variables";
import { VariableGlyph } from "../../primitives/VariableGlyph";
import { VariableValueInput } from "../fields/VariableValueInput";
import { useTranslations } from "next-intl";

export interface VariablesTableContext {
  readonly collection: VariableCollection;
  readonly canEdit: boolean;
  readonly renamingId: string | null;
  readonly onRename: (variable: Variable, name: string) => void;
  readonly onRenameStart: (variableId: string) => void;
  readonly onRenameEnd: () => void;
  readonly onValueChange: (
    variableId: string,
    modeId: string,
    value: VariableValue,
  ) => void;
  readonly onDuplicate: (variable: Variable) => void;
  readonly onDelete: (variable: Variable) => void;
}

function valueIn(
  variable: Variable,
  collection: VariableCollection,
  modeId: string,
): VariableValue {
  return (
    readVariableValue(variable, modeId, collection.defaultModeId) ??
    defaultVariableValue(variable.type)
  );
}

interface VariablesTableRowProps {
  readonly variable: Variable;
  readonly context: VariablesTableContext;
}

type VariablesCellProps = VariablesTableRowProps;

export function VariablesTableRow(props: VariablesTableRowProps) {
  const { context } = props;

  return (
    <tr className="group">
      <VariableNameCell {...props} />
      {context.collection.modes.map((mode) => (
        <VariableModeCell key={mode.id} {...props} mode={mode} />
      ))}
      <VariableActionsCell {...props} />
    </tr>
  );
}

function VariableNameCell({ variable, context }: VariablesCellProps) {
  const t = useTranslations("editor.variables");
  const { collection } = context;

  return (
    <th
      scope="row"
      className="sticky left-0 z-10 border-b border-edge bg-panel px-3 py-1.5 text-left align-top font-normal"
    >
      <div className="flex h-7 min-w-0 items-center gap-2">
        <VariableGlyph
          type={variable.type}
          value={valueIn(variable, collection, collection.defaultModeId)}
        />
        {context.renamingId === variable.id ? (
          <InlineRenameInput
            label={variable.name}
            ariaLabel={t("nameLabel")}
            onCommit={(name) => context.onRename(variable, name)}
            onClose={context.onRenameEnd}
          />
        ) : (
          <button
            type="button"
            title={variable.name}
            disabled={!context.canEdit}
            onDoubleClick={() => context.onRenameStart(variable.id)}
            className="min-w-0 flex-1 truncate rounded-sm text-left text-xs text-text outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:cursor-default"
          >
            {variable.name}
          </button>
        )}
      </div>
    </th>
  );
}

function VariableModeCell({
  variable,
  context,
  mode,
}: VariablesCellProps & { readonly mode: VariableMode }) {
  const t = useTranslations("editor.variables");
  const value = valueIn(variable, context.collection, mode.id);

  return (
    <td className="border-b border-edge px-2 py-1.5 align-top">
      {context.canEdit ? (
        <VariableValueInput
          label={t("valueLabel", { name: variable.name, mode: mode.name })}
          value={value}
          onCommit={(next) => context.onValueChange(variable.id, mode.id, next)}
        />
      ) : (
        <p className="flex h-7 items-center truncate text-xs text-text tabular-nums">
          {formatVariableValue(value)}
        </p>
      )}
    </td>
  );
}

function VariableActionsCell({ variable, context }: VariablesCellProps) {
  const t = useTranslations("editor.variables");
  const [isRenamePending, setIsRenamePending] = useState(false);

  const handleCloseAutoFocus = (event: Event) => {
    if (!isRenamePending) return;
    event.preventDefault();
    setIsRenamePending(false);
    context.onRenameStart(variable.id);
  };

  return (
    <td className="border-b border-edge px-1 py-1.5 align-top">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton
            aria-label={t("menu.moreActions", { name: variable.name })}
            size="icon-xs"
            className="mt-0.5"
          >
            <MoreHorizontal aria-hidden="true" />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-44"
          onCloseAutoFocus={handleCloseAutoFocus}
        >
          <VariableMenuItems
            variable={variable}
            context={context}
            onRenameRequest={() => setIsRenamePending(true)}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </td>
  );
}

function VariableMenuItems({
  variable,
  context,
  onRenameRequest,
}: VariablesCellProps & { readonly onRenameRequest: () => void }) {
  const t = useTranslations("editor.variables");
  const { copy } = useCopyToClipboard();

  if (!context.canEdit) {
    return (
      <DropdownMenuItem
        className="text-xs"
        onSelect={() => copy(variable.name, t("menu.nameCopied"))}
      >
        {t("menu.copyName")}
      </DropdownMenuItem>
    );
  }
  return (
    <>
      <DropdownMenuItem className="text-xs" onSelect={onRenameRequest}>
        {t("menu.rename")}
      </DropdownMenuItem>
      <DropdownMenuItem
        className="text-xs"
        onSelect={() => context.onDuplicate(variable)}
      >
        {t("menu.duplicate")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        className="text-xs"
        onSelect={() => context.onDelete(variable)}
      >
        {t("menu.delete")}
      </DropdownMenuItem>
    </>
  );
}
