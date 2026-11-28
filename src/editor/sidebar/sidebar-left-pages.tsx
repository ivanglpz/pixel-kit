import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import { Reorder, useDragControls } from "framer-motion";
import { File, FolderCog, GripVertical, Plus, Trash } from "lucide-react";
import { useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  selectCurrentPageId,
  selectPageById,
  selectPages,
} from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useDispatch } from "../bridge/useDispatch";
import { Input } from "../components/input";
import { DEFAULT_PAGE_COLOR } from "../core/factory";
import { useReorderDraft } from "../hooks/useReorderDraft";

interface PageRowProps {
  pageId: string;
  onDragEnd: () => void;
}

function PageRow({ pageId, onDragEnd }: PageRowProps) {
  const dispatch = useDispatch();
  const rootDragControls = useDragControls();

  const [isRenaming, setIsRenaming] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const page = useCoreSelector("doc", (snapshot) =>
    selectPageById(snapshot, pageId),
  );
  const currentPageId = useCoreSelector("doc", selectCurrentPageId);

  if (page === null) return null;

  const isSelected = currentPageId === pageId;

  const handleSelect = () => {
    dispatch({ kind: "setPage", pageId });
  };

  const handleRename = (name: string) => {
    dispatch({ kind: "renamePage", pageId, name });
  };

  const handleDelete = () => {
    dispatch({ kind: "deletePage", pageId });
  };

  const handleDragStart = (event: React.PointerEvent) => {
    event.stopPropagation();
    rootDragControls.start(event);
  };

  return (
    <Reorder.Item
      value={pageId}
      dragListener={false}
      dragControls={rootDragControls}
      onDragEnd={onDragEnd}
      style={{
        borderRadius: "6px",
        userSelect: "none",
      }}
      whileDrag={{
        scale: 1.02,
        boxShadow: "0px 5px 15px rgba(0,0,0,0.2)",
        zIndex: 1000,
      }}
    >
      <ContextMenu>
        <ContextMenuTrigger>
          <div
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={cn(
              "p-1.5 rounded-[6px] items-center gap-1.5 grid grid-cols-[15px_15px_1fr] hover:bg-gray-100 hover:dark:bg-gray-800",
              isSelected ? "dark:bg-gray-800" : "dark:bg-transparent",
              isSelected ? "bg-gray-150" : "bg-transparent",
            )}
            onClick={handleSelect}
            onDoubleClick={() => {
              setIsRenaming(true);
              handleSelect();
            }}
            onBlur={() => setIsRenaming(false)}
          >
            <div
              className="flex justify-center items-center cursor-grab active:cursor-grabbing"
              onPointerDown={handleDragStart}
            >
              <GripVertical size={14} opacity={isHovered ? 1 : 0.3} />
            </div>
            <File size={14} />
            {isRenaming ? (
              <Input.Text
                value={page.name}
                onChange={handleRename}
                style={{
                  width: "auto",
                  border: "none",
                  backgroundColor: "transparent",
                  color: "text",
                  paddingLeft: "0px",
                  padding: "sm",
                  height: "15px",
                  borderRadius: "0px",
                  fontSize: "x-small",
                }}
              />
            ) : (
              <span className="text-[length:x-small]">{page.name}</span>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="p-2 flex flex-col w-[210px] h-[260px] text-[12px]">
          <ContextMenuItem
            className="text-[12px]"
            onClick={() => setIsRenaming(true)}
          >
            <FolderCog size={14} />
            Rename
          </ContextMenuItem>
          <ContextMenuItem className="text-[12px]" onClick={handleDelete}>
            <Trash size={14} />
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </Reorder.Item>
  );
}

export function SidebarLeftPages() {
  const dispatch = useDispatch();
  const listEndRef = useRef<HTMLDivElement>(null);

  const pages = useCoreSelector("doc", selectPages);

  const pageIds = pages.map((page) => page.id);

  const reorder = useReorderDraft(pageIds, (moved) =>
    dispatch({ kind: "reorderPage", pageId: moved.id, index: moved.index }),
  );

  const handleAddPage = () => {
    dispatch({
      kind: "addPage",
      pageId: uuidv4(),
      name: `Page ${pages.length + 1}`,
      color: DEFAULT_PAGE_COLOR,
    });
    setTimeout(() => {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <section className="flex flex-col">
      <header className={"p-2 flex items-center justify-between"}>
        <p className="text-[length:small] font-semibold">Pages</p>
        <button
          className="flex flex-row gap-1 items-center"
          onClick={handleAddPage}
        >
          <Plus size={14} />
        </button>
      </header>

      <Reorder.Group
        axis="y"
        values={[...reorder.orderedIds]}
        onReorder={reorder.handleReorder}
        style={{
          display: "flex",
          flexDirection: "column",
          listStyle: "none",
          margin: 0,
          padding: 0,
          overflowY: "scroll",
          height: "100%",
          overflowX: "hidden",
        }}
      >
        {reorder.orderedIds.map((pageId) => (
          <PageRow
            key={pageId}
            pageId={pageId}
            onDragEnd={reorder.handleDragEnd}
          />
        ))}
        <div ref={listEndRef} />
      </Reorder.Group>
    </section>
  );
}
