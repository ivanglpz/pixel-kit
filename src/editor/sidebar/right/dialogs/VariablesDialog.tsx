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
import type { VariableChangeStatus } from "@/hooks/useVariableChanges";
import type { VariablesDialogFilter } from "@/stores/leftSidebar";
import { cn } from "@/lib/utils";
import { InlineRenameInput } from "../../../components/InlineRenameInput";
import { useEditorVariables } from "../../../hooks/useEditorVariables";
import { useLeftSidebarTab } from "../../../hooks/useLeftSidebarTab";
import { useVariableActions } from "../../../hooks/useVariableActions";
import {
  filterVariablesForNav,
  groupVariables,
  liveVariables,
  VARIABLE_TYPE_LABELS,
  type VariableNavTarget,
} from "../../../utils/variables";
import type { Variable, VariableType } from "../../../variables";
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

const NEW_VARIABLE_OPTIONS: readonly {
  readonly type: VariableType;
  readonly label: string;
}[] = [
  { type: "color", label: "Color" },
  { type: "number", label: "Number" },
  { type: "textStyle", label: "Text style" },
];

interface NavButtonProps {
  readonly label: string;
  readonly count: number;
  readonly isActive: boolean;
  readonly isNested: boolean;
  readonly onSelect: () => void;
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
  return (
    <p
      aria-live="polite"
      className="flex h-5 items-center gap-1 text-2xs text-faint"
    >
      {status === "pending" ? "Saving…" : null}
      {status === "success" ? "Saved" : null}
      {status === "error" ? (
        <>
          Couldn&apos;t save ·
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-5 px-1 text-2xs"
            onClick={onRetry}
          >
            Retry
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
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" size="sm" className="h-7 gap-1 text-xs">
          <Plus aria-hidden="true" className="size-3.5" />
          New
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {NEW_VARIABLE_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.type}
            className="text-xs"
            onSelect={() => onCreate(option.type)}
          >
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function VariablesDialogBody({
  initialFilter,
}: {
  readonly initialFilter: VariablesDialogFilter;
}) {
  const { organizationName, canEdit, variables, changes, collection } =
    useEditorVariables();
  const actions = useVariableActions();
  const [nav, setNav] = useState<VariableNavTarget>({
    type: initialFilter,
    folder: null,
  });
  const [query, setQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renamingModeId, setRenamingModeId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Variable | null>(null);

  const live = liveVariables(collection);
  const groups = groupVariables(live, "");
  const rows = filterVariablesForNav(live, nav, query);
  const owner = organizationName ?? "this organization";
  const hasLoadError = variables.isError && variables.data === undefined;
  const context: VariablesTableContext | null =
    collection === null
      ? null
      : {
          collection,
          canEdit,
          renamingId,
          onRename: actions.rename,
          onRenameStart: setRenamingId,
          onRenameEnd: () => setRenamingId(null),
          onValueChange: actions.setValue,
          onDuplicate: actions.duplicate,
          onDelete: setDeleting,
        };

  const handleCreate = (type: VariableType) => {
    const folder = nav.type === type ? nav.folder : null;
    const id = actions.create(type, folder);
    if (id === null) return;
    setQuery("");
    setNav({ type, folder });
    setRenamingId(id);
  };

  const handleDelete = (variableId: string) => {
    actions.remove(variableId);
    setDeleting(null);
  };

  const renderTable = () => {
    if (variables.isPending) return <VariablesLoading />;
    if (hasLoadError) return null;
    if (live.length === 0 || context === null) {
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
      <table className="w-full min-w-max border-separate border-spacing-0 text-xs">
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky top-0 left-0 z-30 w-56 max-w-56 min-w-56 border-b border-edge bg-panel px-3 py-2 text-left text-2xs font-medium text-subtle"
            >
              Name
            </th>
            {context.collection.modes.map((mode) => (
              <th
                key={mode.id}
                scope="col"
                className="sticky top-0 z-20 min-w-44 border-b border-edge bg-panel px-2 py-2 text-left text-2xs font-medium text-subtle"
              >
                {renamingModeId === mode.id ? (
                  <InlineModeRename
                    name={mode.name}
                    onCommit={(name) => actions.renameMode(mode.id, name)}
                    onClose={() => setRenamingModeId(null)}
                  />
                ) : (
                  <button
                    type="button"
                    title={canEdit ? "Rename mode" : mode.name}
                    disabled={!canEdit}
                    onClick={() => setRenamingModeId(mode.id)}
                    className="max-w-full truncate rounded-sm text-left outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60 disabled:hover:text-subtle"
                  >
                    {mode.name}
                  </button>
                )}
              </th>
            ))}
            <th
              scope="col"
              className="sticky top-0 z-20 w-10 border-b border-edge bg-panel"
            >
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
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
  };

  return (
    <>
      <DialogHeader className="relative gap-1 border-b border-edge px-4 py-3 text-left">
        <DialogTitle className="truncate pr-8 text-sm">
          {organizationName === null
            ? "Variables"
            : `Variables · ${organizationName}`}
        </DialogTitle>
        <DialogDescription className="text-xs text-subtle">
          Shared with every project in {owner}.
        </DialogDescription>
        <SaveStatus status={changes.status} onRetry={changes.retry} />
        <DialogClose asChild>
          <IconButton
            aria-label="Close"
            size="icon-sm"
            className="absolute top-3 right-3"
          >
            <X aria-hidden="true" />
          </IconButton>
        </DialogClose>
      </DialogHeader>
      <div className="grid min-h-0 flex-1 grid-cols-[180px_minmax(0,1fr)]">
        <nav
          aria-label="Variable groups"
          className="flex min-h-0 flex-col gap-0.5 overflow-y-auto border-r border-edge p-2"
        >
          <NavButton
            label="All"
            count={live.length}
            isActive={isSameNav(nav, { type: "all", folder: null })}
            isNested={false}
            onSelect={() => setNav({ type: "all", folder: null })}
          />
          {groups.map((group) => {
            const { type } = group;
            return (
              <div key={type} className="flex flex-col gap-0.5">
                <NavButton
                  label={VARIABLE_TYPE_LABELS[type]}
                  count={group.count}
                  isActive={isSameNav(nav, { type, folder: null })}
                  isNested={false}
                  onSelect={() => setNav({ type, folder: null })}
                />
                {group.folders.map((folder) => (
                  <NavButton
                    key={folder.folder}
                    label={folder.folder}
                    count={folder.variables.length}
                    isActive={isSameNav(nav, { type, folder: folder.folder })}
                    isNested
                    onSelect={() => setNav({ type, folder: folder.folder })}
                  />
                ))}
              </div>
            );
          })}
        </nav>
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="flex items-center gap-2 border-b border-edge p-2">
            <div className="min-w-0 flex-1">
              <AssetSearch
                label="Search variables"
                query={query}
                isDisabled={live.length === 0}
                onQueryChange={setQuery}
              />
            </div>
            {canEdit ? <NewVariableMenu onCreate={handleCreate} /> : null}
          </div>
          {hasLoadError ? (
            <Alert variant="destructive" className="m-2 w-auto">
              <AlertDescription className="flex items-center justify-between gap-2 text-xs">
                We couldn&apos;t load the variables.
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => variables.refetch()}
                >
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          ) : null}
          <div className="min-h-0 flex-1 overflow-auto">{renderTable()}</div>
        </div>
      </div>
      <DeleteVariableDialog
        variable={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </>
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
  return (
    <div className="flex h-5 items-center">
      <InlineRenameInput
        label={name}
        ariaLabel="Mode name"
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
