import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Nodes,
  ROOT_LOCK_INHERITANCE,
} from "@/editor/sidebar/sidebar-left-nodes";
import { Reorder, useDragControls } from "framer-motion";
import { Trash } from "lucide-react";
import { selectCurrentPageId, selectRootIds } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useDispatch } from "../bridge/useDispatch";
import { useReorderDraft } from "../hooks/useReorderDraft";

interface RootNodeRowProps {
  nodeId: string;
  onDragEnd: () => void;
}

function RootNodeRow({ nodeId, onDragEnd }: RootNodeRowProps) {
  const rootDragControls = useDragControls();

  return (
    <Reorder.Item
      value={nodeId}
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
      <Nodes
        nodeId={nodeId}
        options={ROOT_LOCK_INHERITANCE}
        dragControls={rootDragControls}
      />
    </Reorder.Item>
  );
}

export function SidebarLeftShapes() {
  const dispatch = useDispatch();

  const pageId = useCoreSelector("doc", selectCurrentPageId);
  const rootIds = useCoreSelector("doc", selectRootIds);

  const reorder = useReorderDraft(rootIds, (moved) => {
    if (pageId === null) return;
    dispatch({
      kind: "reorder",
      pageId,
      nodeId: moved.id,
      index: moved.index,
    });
  });

  const handleDeleteAll = () => {
    if (pageId === null || rootIds.length === 0) return;
    dispatch({ kind: "deleteNodes", pageId, nodeIds: rootIds });
  };

  return (
    <section className="flex flex-col overflow-hidden h-full">
      <ContextMenu>
        <ContextMenuTrigger>
          <header className={"p-2 flex items-center justify-between"}>
            <p className="text-[length:small] font-semibold">Shapes</p>
          </header>
        </ContextMenuTrigger>
        <ContextMenuContent className="p-2 flex flex-col w-[210px] h-[260px] text-[12px]">
          <ContextMenuItem className="text-[12px]" onClick={handleDeleteAll}>
            <Trash size={14} />
            Delete All
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <div className="overflow-scroll h-full">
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
          }}
        >
          {reorder.orderedIds.map((nodeId) => (
            <RootNodeRow
              key={nodeId}
              nodeId={nodeId}
              onDragEnd={reorder.handleDragEnd}
            />
          ))}
        </Reorder.Group>
      </div>
    </section>
  );
}
