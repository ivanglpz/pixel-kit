import { useState } from "react";
import { useSelectedVariableIds } from "../../../bridge/useSelectedBindings";
import { useEditorVariables } from "@/editor/hooks/variables/useEditorVariables";
import { useLeftSidebarTab } from "../../../hooks/useLeftSidebarTab";
import { useVariableActions } from "@/editor/hooks/variables/useVariableActions";
import {
  groupVariables,
  liveVariables,
  readVariableValue,
} from "../../../utils/variables";
import type { Variable, VariableType } from "../../../variables";
import { DeleteVariableDialog } from "../../right/dialogs/DeleteVariableDialog";
import { AssetSearch } from "../assets/AssetSearch";
import {
  VariablesEmpty,
  VariablesLoadError,
  VariablesLoading,
  VariablesNoResults,
} from "./VariableListStates";
import { VariableModeBar } from "./VariableModeBar";
import type { VariableRowContext } from "./VariableRow";
import { VariableTypeSection } from "./VariableTypeSection";
import { selectCurrentPageHasBindings } from "../../../bridge/selectors";
import { useCoreSelector } from "../../../bridge/useCoreSelector";
import type { Dispatch, SetStateAction } from "react";
import { useTranslations } from "next-intl";

interface VariablesBodyProps {
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  readonly onDelete: (variable: Variable) => void;
}

interface VariablesToolbarProps {
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
}

function useVariableTree(
  query: string,
  onQueryChange: (query: string) => void,
) {
  const actions = useVariableActions();
  const [collapsed, setCollapsed] = useState<readonly string[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);

  const handleToggle = (key: string) => {
    setCollapsed((current) =>
      current.includes(key)
        ? current.filter((candidate) => candidate !== key)
        : [...current, key],
    );
  };

  const handleCreate = (type: VariableType) => {
    const id = actions.create(type, null);
    if (id === null) return;
    onQueryChange("");
    setCollapsed((current) => current.filter((key) => key !== type));
    setRenamingId(id);
  };

  return { collapsed, renamingId, setRenamingId, handleToggle, handleCreate };
}

function useVariableRowContext(
  renamingId: string | null,
  setRenamingId: Dispatch<SetStateAction<string | null>>,
  onDelete: (variable: Variable) => void,
): VariableRowContext {
  const { canEdit, collection, modeId } = useEditorVariables();
  const actions = useVariableActions();
  const boundIds = useSelectedVariableIds();

  return {
    canEdit,
    boundIds,
    renamingId,
    valueOf: (variable) =>
      collection === null || modeId === null
        ? null
        : readVariableValue(variable, modeId, collection.defaultModeId),
    onRename: actions.rename,
    onRenameStart: setRenamingId,
    onRenameEnd: () => setRenamingId(null),
    onDuplicate: actions.duplicate,
    onDelete,
  };
}

export function VariablesPanel() {
  const actions = useVariableActions();
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState<Variable | null>(null);

  const handleDelete = (variableId: string) => {
    actions.remove(variableId);
    setDeleting(null);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <VariablesToolbar query={query} onQueryChange={setQuery} />
      <div className="min-h-0 flex-1 overflow-y-auto pb-3">
        <VariablesBody
          query={query}
          onQueryChange={setQuery}
          onDelete={setDeleting}
        />
      </div>
      <DeleteVariableDialog
        variable={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function VariablesToolbar({ query, onQueryChange }: VariablesToolbarProps) {
  const t = useTranslations("editor.variables");
  const { canEdit, collection, modeId, setModeId } = useEditorVariables();
  const { openVariablesDialog } = useLeftSidebarTab();
  const pageUsesVariables = useCoreSelector(
    "doc",
    selectCurrentPageHasBindings,
  );
  const hasModes = collection !== null && collection.modes.length > 1;

  return (
    <div className="flex flex-col gap-2 px-3 pt-2 pb-2">
      <AssetSearch
        label={t("search")}
        query={query}
        isDisabled={liveVariables(collection).length === 0}
        onQueryChange={onQueryChange}
      />
      <VariableModeBar
        collection={collection}
        modeId={modeId}
        canEdit={canEdit}
        onModeChange={setModeId}
        onManage={() => openVariablesDialog("all")}
      />
      {hasModes && !pageUsesVariables && (
        <p className="text-2xs text-subtle">{t("modeWithoutBindings")}</p>
      )}
    </div>
  );
}

function VariablesBody(props: VariablesBodyProps) {
  const { variables } = useEditorVariables();

  if (variables.isPending) return <VariablesLoading />;

  if (variables.isError && variables.data === undefined) {
    return <VariablesLoadError onRetry={() => variables.refetch()} />;
  }

  return <VariablesContent {...props} />;
}

function VariablesContent(props: VariablesBodyProps) {
  const editor = useEditorVariables();
  const tree = useVariableTree(props.query, props.onQueryChange);
  const context = useVariableRowContext(
    tree.renamingId,
    tree.setRenamingId,
    props.onDelete,
  );
  const { query, onQueryChange } = props;
  const live = liveVariables(editor.collection);
  const groups = groupVariables(live, query);
  const isSearching = query.trim() !== "";

  if (live.length === 0) {
    return (
      <VariablesEmpty
        organizationName={editor.organizationName}
        canCreate={editor.canEdit}
        onCreate={() => tree.handleCreate("color")}
      />
    );
  }
  if (isSearching && groups.every((group) => group.count === 0)) {
    return (
      <VariablesNoResults query={query} onClear={() => onQueryChange("")} />
    );
  }
  return groups
    .filter((group) => !isSearching || group.count > 0)
    .map((group) => (
      <VariableTypeSection
        key={group.type}
        group={group}
        collapsed={isSearching ? [] : tree.collapsed}
        context={context}
        onToggle={tree.handleToggle}
        onCreate={() => tree.handleCreate(group.type)}
      />
    ));
}
