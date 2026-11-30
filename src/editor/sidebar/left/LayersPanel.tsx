import { IconButton } from "@/components/ui/icon-button";
import { Layers, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { selectCurrentPage, selectSelectedIds } from "../../bridge/selectors";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import type { PageState } from "../../core/document";
import { useDispatch } from "../../bridge/useDispatch";
import { useLayerDrag } from "../../hooks/useLayerDrag";
import { useRevealAddedSelection } from "../../hooks/useRevealAddedSelection";
import { useVirtualRows } from "@/editor/hooks/list/useVirtualRows";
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
import { useTranslations } from "next-intl";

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

function buildLayerRows(
  page: PageState | null,
  collapsedIds: readonly string[],
  selectedIds: readonly string[],
): readonly FlatLayer[] {
  if (page === null) return NO_ROWS;
  return flattenLayers(
    page,
    collapsedIds,
    selectionAncestorIds(page, selectedIds),
  );
}

export function LayersPanel() {
  const t = useTranslations("editor.layers");
  const dispatch = useDispatch();

  const containerRef = useRef<HTMLDivElement>(null);
  const [collapsedIds, setCollapsedIds] = useState<readonly string[]>(NO_IDS);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const page = useCoreSelector("doc", selectCurrentPage);
  const selectedIds = useCoreSelector("selection", selectSelectedIds);

  const virtual = useVirtualRows(
    containerRef,
    buildLayerRows(page, collapsedIds, selectedIds).length,
    LAYER_ROW_HEIGHT,
    OVERSCAN_ROWS,
  );
  const drag = useLayerDrag(
    buildLayerRows(page, collapsedIds, selectedIds),
    containerRef,
    (nodeId, index) => {
      if (page === null) return;
      dispatch({ kind: "reorder", pageId: page.id, nodeId, index });
    },
  );

  const rows = buildLayerRows(page, collapsedIds, selectedIds);
  const hasLayers = rows.length > 0;
  const visibleRows = rows.slice(virtual.start, virtual.end);

  const handleToggleExpand = (nodeId: string, isExpanded: boolean) => {
    setCollapsedIds((current) => toggledIn(current, nodeId, isExpanded));
  };

  const handleDeleteAll = () => {
    if (page === null || page.rootIds.length === 0) return;
    dispatch({ kind: "deleteNodes", pageId: page.id, nodeIds: page.rootIds });
  };

  useRevealAddedSelection(selectedIds, rows, virtual.scrollToIndex);

  return (
    <section
      aria-label={t("title")}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <SidebarSectionHeader
        title={t("title")}
        actions={
          <IconButton
            aria-label={t("deleteAllLabel")}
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
          aria-label={t("title")}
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
            <p className="text-xs font-medium text-text">{t("emptyTitle")}</p>
            <p className="text-2xs text-subtle">{t("emptyDescription")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
