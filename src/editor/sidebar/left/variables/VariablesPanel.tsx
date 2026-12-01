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
import { useTranslations } from "next-intl";

export function VariablesPanel() {
  const t = useTranslations("editor.variables");
  const {
    organizationName,
    canEdit,
    variables,
    collection,
    modeId,
    setModeId,
  } = useEditorVariables();
  const actions = useVariableActions();
  const { openVariablesDialog } = useLeftSidebarTab();
  const boundIds = useSelectedVariableIds();
  const pageUsesVariables = useCoreSelector(
    "doc",
    selectCurrentPageHasBindings,
  );
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<readonly string[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Variable | null>(null);

  const live = liveVariables(collection);
  const groups = groupVariables(live, query);
  const matchCount = groups.reduce((total, group) => total + group.count, 0);
  const isSearching = query.trim() !== "";
  const hasModes = collection !== null && collection.modes.length > 1;
  const isLoading = variables.isPending;
  const hasLoadError = variables.isError && variables.data === undefined;

  const context: VariableRowContext = {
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
    onDelete: setDeleting,
  };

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
    setQuery("");
    setCollapsed((current) => current.filter((key) => key !== type));
    setRenamingId(id);
  };

  const handleDelete = (variableId: string) => {
    actions.remove(variableId);
    setDeleting(null);
  };

  const renderBody = () => {
    if (isLoading) return <VariablesLoading />;
    if (hasLoadError) {
      return <VariablesLoadError onRetry={() => variables.refetch()} />;
    }
    if (live.length === 0) {
      return (
        <VariablesEmpty
          organizationName={organizationName}
          canCreate={canEdit}
          onCreate={() => handleCreate("color")}
        />
      );
    }
    if (isSearching && matchCount === 0) {
      return <VariablesNoResults query={query} onClear={() => setQuery("")} />;
    }
    return groups
      .filter((group) => !isSearching || group.count > 0)
      .map((group) => (
        <VariableTypeSection
          key={group.type}
          group={group}
          collapsed={isSearching ? [] : collapsed}
          context={context}
          onToggle={handleToggle}
          onCreate={() => handleCreate(group.type)}
        />
      ));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 px-3 pt-2 pb-2">
        <AssetSearch
          label={t("search")}
          query={query}
          isDisabled={live.length === 0}
          onQueryChange={setQuery}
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
      <div className="min-h-0 flex-1 overflow-y-auto pb-3">{renderBody()}</div>
      <DeleteVariableDialog
        variable={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
