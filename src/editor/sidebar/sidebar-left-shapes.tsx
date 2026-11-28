import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { LayerRow } from "@/editor/sidebar/sidebar-left-nodes";
import { Trash } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { selectCurrentPage, selectSelectedIds } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useDispatch } from "../bridge/useDispatch";
import { useLayerDrag } from "../hooks/useLayerDrag";
import { useVirtualRows } from "../hooks/useVirtualRows";
import {
  flattenLayers,
  LAYER_INDENT_PX,
  LAYER_ROW_HEIGHT,
  selectionAncestorIds,
  type FlatLayer,
} from "../utils/layer-tree";

const OVERSCAN_ROWS = 8;
const DROP_LINE_INSET = 30;
const NO_IDS: readonly string[] = [];
const NO_ROWS: readonly FlatLayer[] = [];

function toggledIn(
  ids: readonly string[],
  id: string,
  shouldContain: boolean,
): readonly string[] {
  const others = ids.filter((candidate) => candidate !== id);
  return shouldContain ? [...others, id] : others;
}

export function SidebarLeftShapes() {
  const dispatch = useDispatch();

  const containerRef = useRef<HTMLDivElement>(null);
  const previousSelectionRef = useRef<readonly string[]>(NO_IDS);
  const [collapsedIds, setCollapsedIds] = useState<readonly string[]>(NO_IDS);

  const page = useCoreSelector("doc", selectCurrentPage);
  const selectedIds = useCoreSelector("selection", selectSelectedIds);

  const forcedOpenIds =
    page === null ? NO_IDS : selectionAncestorIds(page, selectedIds);
  const rows =
    page === null ? NO_ROWS : flattenLayers(page, collapsedIds, forcedOpenIds);

  const virtual = useVirtualRows(
    containerRef,
    rows.length,
    LAYER_ROW_HEIGHT,
    OVERSCAN_ROWS,
  );
  const drag = useLayerDrag(rows, containerRef, (nodeId, index) => {
    if (page === null) return;
    dispatch({ kind: "reorder", pageId: page.id, nodeId, index });
  });

  const revealAddedSelection = useEffectEvent(
    (previousIds: readonly string[]) => {
      const addedId = selectedIds.findLast((id) => !previousIds.includes(id));
      const index = rows.findIndex((row) => row.id === addedId);
      if (index !== -1) virtual.scrollToIndex(index);
    },
  );

  useEffect(() => {
    const previousIds = previousSelectionRef.current;
    previousSelectionRef.current = selectedIds;
    const frame = requestAnimationFrame(() =>
      revealAddedSelection(previousIds),
    );
    return () => cancelAnimationFrame(frame);
  }, [selectedIds]);

  const handleToggleExpand = (nodeId: string, isExpanded: boolean) => {
    setCollapsedIds((current) => toggledIn(current, nodeId, isExpanded));
  };

  const handleDeleteAll = () => {
    if (page === null || page.rootIds.length === 0) return;
    dispatch({ kind: "deleteNodes", pageId: page.id, nodeIds: page.rootIds });
  };

  const visibleRows = rows.slice(virtual.start, virtual.end);

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden">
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
      <div
        ref={containerRef}
        onScroll={virtual.handleScroll}
        role="tree"
        aria-label="Layers"
        className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
      >
        <div className="relative" style={{ height: virtual.totalHeight }}>
          {visibleRows.map((row, offset) => (
            <div
              key={row.id}
              className="absolute inset-x-0 top-0"
              style={{
                height: LAYER_ROW_HEIGHT,
                transform: `translateY(${(virtual.start + offset) * LAYER_ROW_HEIGHT}px)`,
              }}
            >
              <LayerRow
                nodeId={row.id}
                depth={row.depth}
                hasChildren={row.hasChildren}
                isExpanded={row.isExpanded}
                isLockedByParent={row.isLockedByParent}
                isHiddenByParent={row.isHiddenByParent}
                isDragging={drag.draggedId === row.id}
                onToggleExpand={handleToggleExpand}
                onDragStart={drag.startDrag}
              />
            </div>
          ))}
          {drag.drop !== null && !drag.drop.isCurrent ? (
            <div
              className="pointer-events-none absolute right-1 top-0 h-0.5 rounded-full bg-brand"
              style={{
                left: drag.drop.depth * LAYER_INDENT_PX + DROP_LINE_INSET,
                transform: `translateY(${drag.drop.top - 1}px)`,
              }}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
