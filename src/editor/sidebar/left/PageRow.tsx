import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Reorder, useDragControls } from "framer-motion";
import { Component, File, GripVertical, Pencil, Trash } from "lucide-react";
import { selectPageHasComponents } from "../../bridge/component-selectors";
import { selectCurrentPageId, selectPageById } from "../../bridge/selectors";
import type { PageState } from "../../core/document";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useDispatch } from "../../bridge/useDispatch";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import { useTranslations } from "next-intl";

interface PageRowProps {
  readonly pageId: string;
  readonly isRenaming: boolean;
  readonly canDelete: boolean;
  readonly onStartRename: (pageId: string) => void;
  readonly onEndRename: () => void;
  readonly onDragEnd: () => void;
}

interface PageRowContentProps extends PageRowProps {
  readonly page: PageState;
  readonly isSelected: boolean;
}

const PAGE_DRAG_STYLE = {
  scale: 1.02,
  boxShadow: "0px 5px 15px rgba(0,0,0,0.2)",
  zIndex: 1000,
};

function pageRowClass(isSelected: boolean) {
  return cn(
    "group flex h-7 items-center gap-1.5 rounded-md px-1.5 text-xs text-text",
    isSelected ? "bg-selected" : "hover:bg-field-hover",
  );
}

function usePageSelect(pageId: string) {
  const dispatch = useDispatch();

  return () => {
    dispatch({ kind: "setPage", pageId });
  };
}

function usePageRenameStart(
  pageId: string,
  onStartRename: (pageId: string) => void,
) {
  const handleSelect = usePageSelect(pageId);

  return () => {
    handleSelect();
    onStartRename(pageId);
  };
}

export function PageRow(props: PageRowProps) {
  const dragControls = useDragControls();
  const page = useCoreSelector("doc", (snapshot) =>
    selectPageById(snapshot, props.pageId),
  );
  const currentPageId = useCoreSelector("doc", selectCurrentPageId);
  const { pageId, onDragEnd } = props;

  if (page === null) return null;

  const isSelected = currentPageId === pageId;
  const isPinned = page.role === "components";

  return (
    <Reorder.Item
      value={pageId}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={onDragEnd}
      className="rounded-md select-none"
      whileDrag={PAGE_DRAG_STYLE}
    >
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div className={pageRowClass(isSelected)}>
            <PageGrip
              isPinned={isPinned}
              onDragStart={(event) => dragControls.start(event)}
            />
            <PageRowContent {...props} page={page} isSelected={isSelected} />
          </div>
        </ContextMenuTrigger>
        <PageMenuContent {...props} />
      </ContextMenu>
    </Reorder.Item>
  );
}

function PageGrip({
  isPinned,
  onDragStart,
}: {
  readonly isPinned: boolean;
  readonly onDragStart: (event: React.PointerEvent) => void;
}) {
  const handleDragStart = (event: React.PointerEvent) => {
    event.stopPropagation();
    onDragStart(event);
  };

  if (isPinned) {
    return <span aria-hidden="true" className="size-3.5 shrink-0" />;
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-3.5 shrink-0 cursor-grab items-center justify-center opacity-0 group-hover:opacity-60 active:cursor-grabbing"
      onPointerDown={handleDragStart}
    >
      <GripVertical size={12} />
    </span>
  );
}

function PageRowContent(props: PageRowContentProps) {
  const t = useTranslations("editor.pages.menu");
  const dispatch = useDispatch();
  const handleSelect = usePageSelect(props.pageId);
  const handleStartRename = usePageRenameStart(
    props.pageId,
    props.onStartRename,
  );
  const { pageId, page, isSelected, isRenaming } = props;
  const isPinned = page.role === "components";

  const handleRename = (name: string) => {
    dispatch({ kind: "renamePage", pageId, name });
  };

  if (isRenaming) {
    return (
      <>
        <PageIcon isPinned={isPinned} />
        <InlineRenameInput
          label={page.name}
          ariaLabel={t("nameLabel")}
          onCommit={handleRename}
          onClose={props.onEndRename}
        />
      </>
    );
  }

  return (
    <button
      type="button"
      title={page.name}
      aria-current={isSelected ? "page" : undefined}
      onClick={handleSelect}
      onDoubleClick={handleStartRename}
      className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
    >
      <PageIcon isPinned={isPinned} />
      <span className="min-w-0 flex-1 truncate">{page.name}</span>
    </button>
  );
}

function PageMenuContent({ pageId, canDelete, onStartRename }: PageRowProps) {
  const t = useTranslations("editor.pages.menu");
  const handleStartRename = usePageRenameStart(pageId, onStartRename);

  return (
    <ContextMenuContent
      className="w-44"
      onCloseAutoFocus={(event) => event.preventDefault()}
    >
      <ContextMenuItem className="text-xs" onClick={handleStartRename}>
        <Pencil size={14} />
        {t("rename")}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <PageDeleteItem pageId={pageId} canDelete={canDelete} />
    </ContextMenuContent>
  );
}

function PageDeleteItem({
  pageId,
  canDelete,
}: {
  readonly pageId: string;
  readonly canDelete: boolean;
}) {
  const t = useTranslations("editor.pages.menu");
  const dispatch = useDispatch();
  const hasComponents = useCoreSelector("doc", (snapshot) =>
    selectPageHasComponents(snapshot, pageId),
  );

  const handleDelete = () => {
    dispatch({ kind: "deletePage", pageId });
  };

  if (hasComponents) return <PageDeleteBlockedItem />;

  return (
    <ContextMenuItem
      className="text-xs"
      variant="destructive"
      disabled={!canDelete}
      onClick={handleDelete}
    >
      <Trash size={14} />
      {t("delete")}
    </ContextMenuItem>
  );
}

function PageDeleteBlockedItem() {
  const t = useTranslations("editor.pages.menu");

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="block">
          <ContextMenuItem className="text-xs" variant="destructive" disabled>
            <Trash size={14} />
            {t("delete")}
          </ContextMenuItem>
        </span>
      </TooltipTrigger>
      <TooltipContent side="right">{t("deleteBlocked")}</TooltipContent>
    </Tooltip>
  );
}

function PageIcon({ isPinned }: { readonly isPinned: boolean }) {
  return isPinned ? (
    <Component size={14} className="shrink-0 text-brand" />
  ) : (
    <File size={14} className="shrink-0 text-subtle" />
  );
}
