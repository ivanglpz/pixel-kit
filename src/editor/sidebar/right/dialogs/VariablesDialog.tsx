import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import type { VariableChangeStatus } from "@/features/variables";
import type { VariablesDialogFilter } from "@/editor/sidebar/left/left-sidebar-store";
import { cn } from "@/lib/utils";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import { useEditorVariables } from "@/editor/hooks/variables/useEditorVariables";
import { useLeftSidebarTab } from "../../../hooks/useLeftSidebarTab";
import { useVariableActions } from "@/editor/hooks/variables/useVariableActions";
import {
  filterVariablesForNav,
  groupVariables,
  liveVariables,
  type VariableNavTarget,
  type VariableTypeGroup,
} from "../../../utils/variables";
import type {
  Variable,
  VariableCollection,
  VariableMode,
  VariableType,
  VariableValue,
} from "../../../variables";
import {
  VariablesEmpty,
  VariablesLoading,
  VariablesNoResults,
} from "../../left/variables/VariableListStates";
import { AssetSearch } from "../../left/assets/AssetSearch";
import { DeleteVariableDialog } from "./DeleteVariableDialog";
import {
  VariablesTableRow,
  type VariablesTableContext,
} from "./VariablesTableRow";
import { useTranslations } from "next-intl";

const NEW_VARIABLE_TYPES: readonly VariableType[] = [
  "color",
  "number",
  "textStyle",
];

interface NavButtonProps {
  readonly label: string;
  readonly count: number;
  readonly isActive: boolean;
  readonly isNested: boolean;
  readonly onSelect: () => void;
}

interface VariablesDialogActions {
  readonly create: (type: VariableType, folder: string | null) => string | null;
  readonly rename: (variable: Variable, raw: string) => void;
  readonly duplicate: (variable: Variable) => void;
  readonly remove: (variableId: string) => void;
  readonly setValue: (
    variableId: string,
    modeId: string,
    value: VariableValue,
  ) => void;
}

interface VariablesDialogState {
  readonly canEdit: boolean;
  readonly collection: VariableCollection | null;
  readonly organizationName: string | null;
  readonly isPending: boolean;
  readonly hasLoadError: boolean;
  readonly retryLoad: () => void;
  readonly actions: VariablesDialogActions;
  readonly nav: VariableNavTarget;
  readonly setNav: (target: VariableNavTarget) => void;
  readonly query: string;
  readonly setQuery: (query: string) => void;
  readonly renamingId: string | null;
  readonly setRenamingId: (id: string | null) => void;
  readonly live: readonly Variable[];
  readonly handleCreate: (type: VariableType) => void;
}

interface DialogPartProps {
  readonly dialog: VariablesDialogState;
}

interface DialogMainProps extends DialogPartProps {
  readonly onDelete: (variable: Variable) => void;
}

interface ModeHeaderCellProps {
  readonly mode: VariableMode;
  readonly canEdit: boolean;
  readonly isRenaming: boolean;
  readonly onStart: () => void;
  readonly onEnd: () => void;
}

interface NavGroupProps {
  readonly group: VariableTypeGroup;
  readonly nav: VariableNavTarget;
  readonly onSelect: (target: VariableNavTarget) => void;
}

function isSameNav(left: VariableNavTarget, right: VariableNavTarget) {
  return left.type === right.type && left.folder === right.folder;
}

function NavButton({
  label,
  count,
  isActive,
  isNested,
  onSelect,
}: NavButtonProps) {
  return (
    <button
      type="button"
      aria-current={isActive ? "true" : undefined}
      title={label}
      onClick={onSelect}
      className={cn(
        "flex h-7 w-full min-w-0 items-center justify-between gap-2 rounded-md px-2 text-left text-xs text-text outline-none hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60",
        isNested && "pl-5 text-subtle",
        isActive && "bg-selected hover:bg-selected",
      )}
    >
      <span className="truncate">{label}</span>
      <span className="shrink-0 text-2xs text-faint tabular-nums">{count}</span>
    </button>
  );
}

function SaveStatus({
  status,
  onRetry,
}: {
  readonly status: VariableChangeStatus;
  readonly onRetry: () => void;
}) {
  const t = useTranslations("editor.variables.dialog");
  return (
    <p
      aria-live="polite"
      className="flex h-5 items-center gap-1 text-2xs text-faint"
    >
      {status === "pending" ? t("saving") : null}
      {status === "success" ? t("saved") : null}
      {status === "error" ? (
        <>
          {t("saveFailed")}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-5 px-1 text-2xs"
            onClick={onRetry}
          >
            {t("retry")}
          </Button>
        </>
      ) : null}
    </p>
  );
}

function NewVariableMenu({
  onCreate,
}: {
  readonly onCreate: (type: VariableType) => void;
}) {
  const t = useTranslations("editor.variables");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" size="sm" className="h-7 gap-1 text-xs">
          <Plus aria-hidden="true" className="size-3.5" />
          {t("dialog.new")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {NEW_VARIABLE_TYPES.map((type) => (
          <DropdownMenuItem
            key={type}
            className="text-xs"
            onSelect={() => onCreate(type)}
          >
            {t(`type.${type}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function useVariablesEditorState() {
  const editor = useEditorVariables();
  const { variables } = editor;
  return {
    canEdit: editor.canEdit,
    collection: editor.collection,
    organizationName: editor.organizationName,
    isPending: variables.isPending,
    hasLoadError: variables.isError && variables.data === undefined,
    retryLoad: () => void variables.refetch(),
  };
}

function useVariablesDialog(
  initialFilter: VariablesDialogFilter,
): VariablesDialogState {
  const editor = useVariablesEditorState();
  const actions = useVariableActions();
  const [nav, setNav] = useState<VariableNavTarget>({
    type: initialFilter,
    folder: null,
  });
  const [query, setQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const live = liveVariables(editor.collection);

  const handleCreate = (type: VariableType) => {
    const folder = nav.type === type ? nav.folder : null;
    const id = actions.create(type, folder);
    if (id === null) return;
    setQuery("");
    setNav({ type, folder });
    setRenamingId(id);
  };

  return {
    ...editor,
    actions,
    nav,
    setNav,
    query,
    setQuery,
    renamingId,
    setRenamingId,
    live,
    handleCreate,
  };
}

function buildTableContext(
  dialog: VariablesDialogState,
  collection: VariableCollection,
  onDelete: (variable: Variable) => void,
): VariablesTableContext {
  const { actions, renamingId, setRenamingId } = dialog;
  return {
    collection,
    canEdit: dialog.canEdit,
    renamingId,
    onRename: actions.rename,
    onRenameStart: setRenamingId,
    onRenameEnd: () => setRenamingId(null),
    onValueChange: actions.setValue,
    onDuplicate: actions.duplicate,
    onDelete,
  };
}

function VariablesDialogBody({
  initialFilter,
}: {
  readonly initialFilter: VariablesDialogFilter;
}) {
  const dialog = useVariablesDialog(initialFilter);
  const [deleting, setDeleting] = useState<Variable | null>(null);

  const handleDelete = (variableId: string) => {
    dialog.actions.remove(variableId);
    setDeleting(null);
  };

  return (
    <>
      <VariablesDialogHeader />
      <div className="grid min-h-0 flex-1 grid-cols-[180px_minmax(0,1fr)]">
        <VariablesNav dialog={dialog} />
        <VariablesMain dialog={dialog} onDelete={setDeleting} />
      </div>
      <DeleteVariableDialog
        variable={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}

function VariablesDialogHeader() {
  const tDialog = useTranslations("editor.variables.dialog");
  const { organizationName, changes } = useEditorVariables();

  return (
    <DialogHeader className="relative gap-1 border-b border-edge px-4 py-3 text-left">
      <DialogTitle className="truncate pr-8 text-sm">
        {organizationName === null
          ? tDialog("title")
          : tDialog("titleNamed", { name: organizationName })}
      </DialogTitle>
      <DialogDescription className="text-xs text-subtle">
        {organizationName === null
          ? tDialog("shared")
          : tDialog("sharedNamed", { name: organizationName })}
      </DialogDescription>
      <SaveStatus status={changes.status} onRetry={changes.retry} />
      <DialogClose asChild>
        <IconButton
          aria-label={tDialog("close")}
          size="icon-sm"
          className="absolute top-3 right-3"
        >
          <X aria-hidden="true" />
        </IconButton>
      </DialogClose>
    </DialogHeader>
  );
}

function VariablesNav({ dialog }: DialogPartProps) {
  const tDialog = useTranslations("editor.variables.dialog");
  const { nav, setNav, live } = dialog;
  const groups = groupVariables(live, "");

  return (
    <nav
      aria-label={tDialog("groups")}
      className="flex min-h-0 flex-col gap-0.5 overflow-y-auto border-r border-edge p-2"
    >
      <NavButton
        label={tDialog("all")}
        count={live.length}
        isActive={isSameNav(nav, { type: "all", folder: null })}
        isNested={false}
        onSelect={() => setNav({ type: "all", folder: null })}
      />
      {groups.map((group) => (
        <VariablesNavGroup
          key={group.type}
          group={group}
          nav={nav}
          onSelect={setNav}
        />
      ))}
    </nav>
  );
}

function VariablesNavGroup({ group, nav, onSelect }: NavGroupProps) {
  const t = useTranslations("editor.variables");
  const { type } = group;

  return (
    <div className="flex flex-col gap-0.5">
      <NavButton
        label={t(`types.${type}`)}
        count={group.count}
        isActive={isSameNav(nav, { type, folder: null })}
        isNested={false}
        onSelect={() => onSelect({ type, folder: null })}
      />
      {group.folders.map((folder) => (
        <NavButton
          key={folder.folder}
          label={folder.folder}
          count={folder.variables.length}
          isActive={isSameNav(nav, { type, folder: folder.folder })}
          isNested
          onSelect={() => onSelect({ type, folder: folder.folder })}
        />
      ))}
    </div>
  );
}

function VariablesMain({ dialog, onDelete }: DialogMainProps) {
  const { hasLoadError, retryLoad } = dialog;

  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <VariablesToolbar dialog={dialog} />
      {hasLoadError ? <VariablesLoadAlert onRetry={retryLoad} /> : null}
      <div className="min-h-0 flex-1 overflow-auto">
        {hasLoadError ? null : (
          <VariablesTableArea dialog={dialog} onDelete={onDelete} />
        )}
      </div>
    </div>
  );
}

function VariablesToolbar({ dialog }: DialogPartProps) {
  const t = useTranslations("editor.variables");
  const { canEdit, live, query, setQuery, handleCreate } = dialog;

  return (
    <div className="flex items-center gap-2 border-b border-edge p-2">
      <div className="min-w-0 flex-1">
        <AssetSearch
          label={t("search")}
          query={query}
          isDisabled={live.length === 0}
          onQueryChange={setQuery}
        />
      </div>
      {canEdit ? <NewVariableMenu onCreate={handleCreate} /> : null}
    </div>
  );
}

function VariablesLoadAlert({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("editor.variables");

  return (
    <Alert variant="destructive" className="m-2 w-auto">
      <AlertDescription className="flex items-center justify-between gap-2 text-xs">
        {t("loadError")}
        <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
          {t("tryAgain")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function VariablesTableArea({ dialog, onDelete }: DialogMainProps) {
  const { nav, query, setQuery, live, handleCreate } = dialog;
  const { collection, isPending, organizationName, canEdit } = dialog;
  const rows = filterVariablesForNav(live, nav, query);

  if (isPending) return <VariablesLoading />;
  if (live.length === 0 || collection === null) {
    return (
      <VariablesEmpty
        organizationName={organizationName}
        canCreate={canEdit}
        onCreate={() => handleCreate("color")}
      />
    );
  }
  if (rows.length === 0) {
    return <VariablesNoResults query={query} onClear={() => setQuery("")} />;
  }
  return (
    <VariablesTable
      rows={rows}
      context={buildTableContext(dialog, collection, onDelete)}
    />
  );
}

function VariablesTable({
  rows,
  context,
}: {
  readonly rows: readonly Variable[];
  readonly context: VariablesTableContext;
}) {
  return (
    <table className="w-full min-w-max border-separate border-spacing-0 text-xs">
      <VariablesTableHead context={context} />
      <tbody>
        {rows.map((variable) => (
          <VariablesTableRow
            key={variable.id}
            variable={variable}
            context={context}
          />
        ))}
      </tbody>
    </table>
  );
}

function VariablesTableHead({
  context,
}: {
  readonly context: VariablesTableContext;
}) {
  const tDialog = useTranslations("editor.variables.dialog");
  const [renamingModeId, setRenamingModeId] = useState<string | null>(null);

  return (
    <thead>
      <tr>
        <th
          scope="col"
          className="sticky top-0 left-0 z-30 w-56 max-w-56 min-w-56 border-b border-edge bg-panel px-3 py-2 text-left text-2xs font-medium text-subtle"
        >
          {tDialog("name")}
        </th>
        {context.collection.modes.map((mode) => (
          <ModeHeaderCell
            key={mode.id}
            mode={mode}
            canEdit={context.canEdit}
            isRenaming={renamingModeId === mode.id}
            onStart={() => setRenamingModeId(mode.id)}
            onEnd={() => setRenamingModeId(null)}
          />
        ))}
        <th
          scope="col"
          className="sticky top-0 z-20 w-10 border-b border-edge bg-panel"
        >
          <span className="sr-only">{tDialog("actions")}</span>
        </th>
      </tr>
    </thead>
  );
}

function ModeHeaderCell(props: ModeHeaderCellProps) {
  const tDialog = useTranslations("editor.variables.dialog");
  const actions = useVariableActions();
  const { mode, canEdit, isRenaming, onStart, onEnd } = props;

  return (
    <th
      scope="col"
      className="sticky top-0 z-20 min-w-44 border-b border-edge bg-panel px-2 py-2 text-left text-2xs font-medium text-subtle"
    >
      {isRenaming ? (
        <InlineModeRename
          name={mode.name}
          onCommit={(name) => actions.renameMode(mode.id, name)}
          onClose={onEnd}
        />
      ) : (
        <button
          type="button"
          title={canEdit ? tDialog("renameMode") : mode.name}
          disabled={!canEdit}
          onClick={onStart}
          className="max-w-full truncate rounded-sm text-left outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60 disabled:hover:text-subtle"
        >
          {mode.name}
        </button>
      )}
    </th>
  );
}

function InlineModeRename({
  name,
  onCommit,
  onClose,
}: {
  readonly name: string;
  readonly onCommit: (name: string) => void;
  readonly onClose: () => void;
}) {
  const t = useTranslations("editor.variables.dialog");
  return (
    <div className="flex h-5 items-center">
      <InlineRenameInput
        label={name}
        ariaLabel={t("modeName")}
        onCommit={onCommit}
        onClose={onClose}
      />
    </div>
  );
}

export function VariablesDialog() {
  const { variablesDialog, closeVariablesDialog } = useLeftSidebarTab();

  return (
    <Dialog
      open={variablesDialog.kind === "open"}
      onOpenChange={(open) => {
        if (!open) closeVariablesDialog();
      }}
    >
      <DialogContent className="flex h-[min(640px,85vh)] max-w-[880px] flex-col gap-0 overflow-hidden p-0 sm:max-w-[880px]">
        {variablesDialog.kind === "open" ? (
          <VariablesDialogBody initialFilter={variablesDialog.filter} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
