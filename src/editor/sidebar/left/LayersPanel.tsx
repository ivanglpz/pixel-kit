import { IconButton } from "@/components/ui/icon-button";
import { Layers, Trash2 } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { selectCurrentPage, selectSelectedIds } from "../../bridge/selectors";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useDispatch } from "../../bridge/useDispatch";
import { useLayerDrag } from "../../hooks/useLayerDrag";
import { useVirtualRows } from "../../hooks/useVirtualRows";
import {
  flattenLayers,
  LAYER_INDENT_PX,
  LAYER_ROW_HEIGHT,
  selectionAncestorIds,
  type FlatLayer,
} from "../../utils/layer-tree";
import { SidebarSectionHeader } from "../primitives/SidebarSectionHeader";
import { DeleteAllLayersDialog } from "./DeleteAllLayersDialog";
import { LayerRow } from "./LayerRow";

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

export function LayersPanel() {
  const dispatch = useDispatch();

  const containerRef = useRef<HTMLDivElement>(null);
  const previousSelectionRef = useRef<readonly string[]>(NO_IDS);
  const [collapsedIds, setCollapsedIds] = useState<readonly string[]>(NO_IDS);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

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

  const hasLayers = rows.length > 0;
  const visibleRows = rows.slice(virtual.start, virtual.end);

  return (
    <section
      aria-label="Layers"
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <SidebarSectionHeader
        title="Layers"
        actions={
          <IconButton
            aria-label="Delete all layers"
            className="size-6 hover:text-destructive"
            disabled={!hasLayers}
            onClick={() => setIsConfirmingDelete(true)}
          >
            <Trash2 />
          </IconButton>
        }
      />
      <DeleteAllLayersDialog
        open={isConfirmingDelete}
        onOpenChange={setIsConfirmingDelete}
        onConfirm={handleDeleteAll}
      />
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={containerRef}
          onScroll={virtual.handleScroll}
          role="tree"
          aria-label="Layers"
          className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2"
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
        {hasLayers ? null : (
          <div
            role="status"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 px-6 text-center"
          >
            <Layers size={20} className="text-faint" />
            <p className="text-xs font-medium text-text">No layers yet</p>
            <p className="text-2xs text-subtle">
              Pick a tool and draw on the canvas
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
