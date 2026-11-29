import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import { Reorder, useDragControls } from "framer-motion";
import { File, GripVertical, Pencil, Trash } from "lucide-react";
import { selectCurrentPageId, selectPageById } from "../../bridge/selectors";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useDispatch } from "../../bridge/useDispatch";
import { InlineRenameInput } from "../../components/InlineRenameInput";
import { useTranslations } from "next-intl";

interface PageRowProps {
  pageId: string;
  isRenaming: boolean;
  canDelete: boolean;
  onStartRename: (pageId: string) => void;
  onEndRename: () => void;
  onDragEnd: () => void;
}

export function PageRow({
  pageId,
  isRenaming,
  canDelete,
  onStartRename,
  onEndRename,
  onDragEnd,
}: PageRowProps) {
  const t = useTranslations("editor.pages.menu");
  const dispatch = useDispatch();
  const dragControls = useDragControls();

  const page = useCoreSelector("doc", (snapshot) =>
    selectPageById(snapshot, pageId),
  );
  const currentPageId = useCoreSelector("doc", selectCurrentPageId);

  if (page === null) return null;

  const isSelected = currentPageId === pageId;

  const handleSelect = () => {
    dispatch({ kind: "setPage", pageId });
  };

  const handleStartRename = () => {
    handleSelect();
    onStartRename(pageId);
  };

  const handleRename = (name: string) => {
    dispatch({ kind: "renamePage", pageId, name });
  };

  const handleDelete = () => {
    dispatch({ kind: "deletePage", pageId });
  };

  const handleDragStart = (event: React.PointerEvent) => {
    event.stopPropagation();
    dragControls.start(event);
  };

  return (
    <Reorder.Item
      value={pageId}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={onDragEnd}
      className="rounded-md select-none"
      whileDrag={{
        scale: 1.02,
        boxShadow: "0px 5px 15px rgba(0,0,0,0.2)",
        zIndex: 1000,
      }}
    >
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className={cn(
              "group flex h-7 items-center gap-1.5 rounded-md px-1.5 text-xs text-text",
              isSelected ? "bg-selected" : "hover:bg-field-hover",
            )}
          >
            <span
              aria-hidden="true"
              className="flex size-3.5 shrink-0 cursor-grab items-center justify-center opacity-0 group-hover:opacity-60 active:cursor-grabbing"
              onPointerDown={handleDragStart}
            >
              <GripVertical size={12} />
            </span>
            {isRenaming ? (
              <>
                <File size={14} className="shrink-0 text-subtle" />
                <InlineRenameInput
                  label={page.name}
                  ariaLabel={t("nameLabel")}
                  onCommit={handleRename}
                  onClose={onEndRename}
                />
              </>
            ) : (
              <button
                type="button"
                title={page.name}
                aria-current={isSelected ? "page" : undefined}
                onClick={handleSelect}
                onDoubleClick={handleStartRename}
                className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
              >
                <File size={14} className="shrink-0 text-subtle" />
                <span className="min-w-0 flex-1 truncate">{page.name}</span>
              </button>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent
          className="w-44"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <ContextMenuItem className="text-xs" onClick={handleStartRename}>
            <Pencil size={14} />
            {t("rename")}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem
            className="text-xs"
            variant="destructive"
            disabled={!canDelete}
            onClick={handleDelete}
          >
            <Trash size={14} />
            {t("delete")}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </Reorder.Item>
  );
}
