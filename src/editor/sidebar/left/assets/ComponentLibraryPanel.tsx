import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { IconButton } from "@/components/ui/icon-button";
import { useCanEditProject } from "@/editor/hooks/project/useCanEditProject";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { cn } from "@/lib/utils";
import { ArrowUpRight, ChevronDown, Component, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type DragEvent } from "react";
import { useComponentActions } from "../../../bridge/useComponentActions";
import {
  useComponentLibrary,
  writeComponentDrag,
  type LibraryItem,
} from "../../../bridge/useComponentLibrary";
import { CREATE_COMPONENT_SHORTCUT_LABEL } from "../../../constants/shortcuts";
import { SidebarSectionHeader } from "../../primitives/SidebarSectionHeader";
import { AssetSearch } from "./AssetSearch";

const SKELETON_ROWS = ["first", "second", "third", "fourth"] as const;

export function ComponentLibraryPanel() {
  const t = useTranslations("editor.components.library");
  const projectId = useRouteProjectId();
  const canEdit = useCanEditProject(projectId);
  const actions = useComponentActions();
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<readonly string[]>([]);
  const library = useComponentLibrary(query);

  const handleToggleGroup = (name: string) =>
    setCollapsed((previous) =>
      previous.includes(name)
        ? previous.filter((candidate) => candidate !== name)
        : [...previous, name],
    );

  const handleInsert = (item: LibraryItem) => {
    if (canEdit) actions.insertAtViewCenter(item.insertId);
  };

  const handleDragStart = (
    event: DragEvent<HTMLButtonElement>,
    item: LibraryItem,
  ) => writeComponentDrag(event.dataTransfer, item.insertId);

  const handleClearQuery = () => setQuery("");

  if (library.isPending && library.total === 0) {
    return (
      <div role="status" className="flex flex-col gap-1 px-2 py-2">
        {SKELETON_ROWS.map((row) => (
          <div
            key={row}
            className="h-8 w-full animate-pulse rounded-md bg-field motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  }

  if (library.total === 0) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-1 px-4 py-8 text-center"
      >
        <Component aria-hidden="true" size={20} className="text-faint" />
        <p className="text-xs font-medium text-text">{t("emptyTitle")}</p>
        <p className="text-2xs text-subtle">
          {t("emptyDescription", { shortcut: CREATE_COMPONENT_SHORTCUT_LABEL })}
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="px-2 pb-2">
        <AssetSearch
          label={t("search")}
          query={query}
          isDisabled={false}
          onQueryChange={setQuery}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {library.groups.length === 0 ? (
          <div
            role="status"
            className="flex flex-col items-center gap-2 px-4 py-8 text-center"
          >
            <p className="text-xs break-words text-subtle">
              {t("noMatch", { query: query.trim() })}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearQuery}
            >
              {t("clearSearch")}
            </Button>
          </div>
        ) : (
          library.groups.map((group) => {
            const isCollapsed = collapsed.includes(group.name);
            return (
              <section key={group.name} aria-label={group.name}>
                <SidebarSectionHeader
                  title={group.name}
                  actions={
                    <IconButton
                      aria-label={t("groupToggle", { name: group.name })}
                      aria-expanded={!isCollapsed}
                      className="size-6"
                      onClick={() => handleToggleGroup(group.name)}
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "transition-transform motion-reduce:transition-none",
                          isCollapsed && "-rotate-90",
                        )}
                      />
                    </IconButton>
                  }
                />
                {isCollapsed ? null : (
                  <ul className="m-0 flex list-none flex-col gap-px px-2">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <ComponentLibraryRow
                          item={item}
                          canEdit={canEdit}
                          onInsert={handleInsert}
                          onGoTo={(target) => actions.goTo(target.id)}
                          onDragStart={handleDragStart}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}

interface ComponentLibraryRowProps {
  readonly item: LibraryItem;
  readonly canEdit: boolean;
  readonly onInsert: (item: LibraryItem) => void;
  readonly onGoTo: (item: LibraryItem) => void;
  readonly onDragStart: (
    event: DragEvent<HTMLButtonElement>,
    item: LibraryItem,
  ) => void;
}

function ComponentLibraryRow({
  item,
  canEdit,
  onInsert,
  onGoTo,
  onDragStart,
}: ComponentLibraryRowProps) {
  const t = useTranslations("editor.components.library");
  const tInstance = useTranslations("editor.components.instance");
  const insertLabel = t("insert", { name: item.name });

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="group relative flex h-8 items-center rounded-md hover:bg-field-hover">
          <button
            type="button"
            title={item.name}
            aria-label={canEdit ? insertLabel : item.name}
            disabled={!canEdit}
            draggable={canEdit}
            onClick={() => onInsert(item)}
            onDragStart={(event) => onDragStart(event, item)}
            className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 text-left text-xs text-text outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:cursor-default"
          >
            <Component
              aria-hidden="true"
              size={14}
              className="shrink-0 text-brand"
            />
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            {item.variantCount > 0 ? (
              <span className="shrink-0 text-2xs text-subtle tabular-nums group-hover:hidden">
                {t("variants", { count: item.variantCount })}
              </span>
            ) : null}
          </button>
          {canEdit ? (
            <IconButton
              aria-label={insertLabel}
              className="absolute right-1 size-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              onClick={() => onInsert(item)}
            >
              <Plus aria-hidden="true" />
            </IconButton>
          ) : null}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent
        className="w-44"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <ContextMenuItem
          className="text-xs"
          disabled={!canEdit}
          onClick={() => onInsert(item)}
        >
          <Plus size={14} />
          {insertLabel}
        </ContextMenuItem>
        <ContextMenuItem className="text-xs" onClick={() => onGoTo(item)}>
          <ArrowUpRight size={14} />
          {tInstance("goTo")}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
