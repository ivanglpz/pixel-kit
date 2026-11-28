import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { iconsWithTools } from "@/editor/icons/tool-icons";
import { cn } from "@/lib/utils";
import { DragControls, Reorder, useDragControls } from "framer-motion";
import * as Lucide from "lucide-react";
import { ReactNode, useEffect, useRef, useState } from "react";
import {
  hasSelectedDescendant as hasSelectedDescendantIn,
  isNodeSelected,
  selectCurrentPageId,
} from "../bridge/selectors";
import { useCoreActions } from "../bridge/useCoreActions";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useDeleteSelected } from "../bridge/useDeleteSelected";
import { useDispatch } from "../bridge/useDispatch";
import { useNode } from "../bridge/useNode";
import { useUpdateNode } from "../bridge/useUpdateNodes";
import { withStableMemo } from "../components/withStableMemo";
import { displayLabel } from "../core/labels";
import { useReorderDraft } from "../hooks/useReorderDraft";

interface LockInheritance {
  isLockedByParent: boolean;
  isHiddenByParent: boolean;
}

export const ROOT_LOCK_INHERITANCE: LockInheritance = {
  isLockedByParent: false,
  isHiddenByParent: false,
};

interface NodesProps {
  nodeId: string;
  depth: number;
  options: LockInheritance;
  dragControls: DragControls;
}

interface DraggableNodeItemProps {
  nodeId: string;
  depth: number;
  childOptions: LockInheritance;
  onDragEnd: () => void;
}

interface LayerToggleProps {
  label: string;
  isActive: boolean;
  isInherited: boolean;
  activeIcon: ReactNode;
  idleIcon: ReactNode;
  onToggle: () => void;
}

interface LayerNameInputProps {
  label: string;
  onCommit: (label: string) => void;
  onClose: () => void;
}

const INDENT_PX = 12;
const NO_CHILD_IDS: readonly string[] = [];

export function Nodes({ nodeId, depth, options, dragControls }: NodesProps) {
  const dispatch = useDispatch();
  const { select, toggleSelect, setTool } = useCoreActions();
  const updateNode = useUpdateNode(nodeId);
  const deleteSelected = useDeleteSelected();

  const [expandedManual, setExpandedManual] = useState<boolean | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  const node = useNode(nodeId);
  const pageId = useCoreSelector("doc", selectCurrentPageId);
  const isSelected = useCoreSelector("selection", (snapshot) =>
    isNodeSelected(snapshot, nodeId),
  );
  const hasSelectedDescendant = useCoreSelector(
    ["doc", "selection"],
    (snapshot) => hasSelectedDescendantIn(snapshot, nodeId),
  );
  const reorder = useReorderDraft(node?.children ?? NO_CHILD_IDS, (moved) => {
    if (pageId === null) return;
    dispatch({
      kind: "reorder",
      pageId,
      nodeId: moved.id,
      index: moved.index,
    });
  });

  const isExpanded = hasSelectedDescendant || (expandedManual ?? true);

  useEffect(() => {
    if (!isSelected) return;

    const frame = requestAnimationFrame(() => {
      rowRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [isSelected, isExpanded]);

  if (node === null) return null;

  const { label, isLocked, visible, isComponent, sourceShapeId } = node.props;
  const tool = node.kind;
  const childIds = node.children;

  const { isLockedByParent, isHiddenByParent } = options;

  const childOptions: LockInheritance = {
    isLockedByParent: isLockedByParent || isLocked,
    isHiddenByParent: isHiddenByParent || !visible,
  };
  const isDimmed = isHiddenByParent || !visible;
  const canExpand = tool === "FRAME" && childIds.length > 0;

  const handleSelect = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setTool("MOVE");
    if (event.shiftKey) {
      toggleSelect(nodeId);
      return;
    }
    select([nodeId]);
  };

  const handleExpandToggle = (event: React.MouseEvent) => {
    event.stopPropagation();
    setExpandedManual(!isExpanded);
  };

  const handleLockToggle = () => {
    if (isLockedByParent) return;
    updateNode({ isLocked: !isLocked });
  };

  const handleVisibilityToggle = () => {
    if (isHiddenByParent) return;
    updateNode({ visible: !visible });
  };

  const handleRename = (nextLabel: string) => {
    updateNode({ label: nextLabel });
  };

  const handleDeleteSelected = () => {
    setTool("MOVE");
    deleteSelected();
  };

  const handleDragStart = (event: React.PointerEvent) => {
    event.stopPropagation();
    dragControls.start(event);
  };

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            ref={rowRef}
            id={nodeId + ` ${tool}`}
            onClick={handleSelect}
            onDoubleClick={() => setIsRenaming(true)}
            style={{ paddingLeft: depth * INDENT_PX }}
            className={cn(
              "group flex h-7 w-full min-w-0 items-center overflow-hidden rounded-[4px] pr-1 text-[11px] text-text select-none",
              isSelected
                ? "bg-gray-150 dark:bg-gray-600"
                : "hover:bg-gray-100 dark:hover:bg-gray-800",
            )}
          >
            <span
              className="flex h-full w-3.5 shrink-0 cursor-grab items-center justify-center opacity-0 group-hover:opacity-50 active:cursor-grabbing"
              onPointerDown={handleDragStart}
            >
              <GripVertical size={12} />
            </span>

            <span className="flex size-4 shrink-0 items-center justify-center">
              {canExpand ? (
                <button
                  type="button"
                  aria-label={isExpanded ? "Collapse" : "Expand"}
                  aria-expanded={isExpanded}
                  onClick={handleExpandToggle}
                  onDoubleClick={(event) => event.stopPropagation()}
                  className="flex size-4 items-center justify-center rounded-[2px] opacity-60 hover:opacity-100"
                >
                  {isExpanded ? (
                    <ChevronDown size={12} />
                  ) : (
                    <ChevronRight size={12} />
                  )}
                </button>
              ) : null}
            </span>

            <span
              className={cn(
                "mr-1.5 flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5",
                isDimmed && "opacity-40",
              )}
            >
              {iconsWithTools[tool]}
            </span>

            {isRenaming ? (
              <LayerNameInput
                label={displayLabel(label)}
                onCommit={handleRename}
                onClose={() => setIsRenaming(false)}
              />
            ) : (
              <span
                title={displayLabel(label)}
                className={cn(
                  "min-w-0 flex-1 truncate",
                  isComponent || sourceShapeId ? "text-brand" : null,
                  isDimmed && "opacity-40",
                )}
              >
                {displayLabel(label)}
              </span>
            )}

            <span className="ml-1 flex shrink-0 items-center gap-px">
              <LayerToggle
                label={isLocked ? "Unlock" : "Lock"}
                isActive={isLocked}
                isInherited={isLockedByParent}
                activeIcon={<Lock size={12} />}
                idleIcon={<Unlock size={12} />}
                onToggle={handleLockToggle}
              />
              <LayerToggle
                label={visible ? "Hide" : "Show"}
                isActive={!visible}
                isInherited={isHiddenByParent}
                activeIcon={<EyeClosed size={12} />}
                idleIcon={<Eye size={12} />}
                onToggle={handleVisibilityToggle}
              />
            </span>
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent
          className="p-2 flex flex-col w-[210px] text-[12px]"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <ContextMenuItem
            className="text-[12px]"
            onClick={() => setIsRenaming(true)}
          >
            <Lucide.Pencil size={14} />
            Rename
          </ContextMenuItem>
          {!sourceShapeId ? (
            <ContextMenuItem
              className="text-[12px]"
              onClick={() => {
                updateNode({ isComponent: !isComponent });
              }}
            >
              <Lucide.Boxes size={14} />
              {isComponent ? "Detach" : "Create"} component
            </ContextMenuItem>
          ) : null}
          {sourceShapeId ? (
            <ContextMenuItem
              className="text-[12px]"
              onClick={() => {
                updateNode({ sourceShapeId: null });
              }}
            >
              <Lucide.Unlink size={14} />
              Detach instance
            </ContextMenuItem>
          ) : null}

          <ContextMenuItem
            className="text-[12px]"
            disabled={isLockedByParent}
            onClick={handleLockToggle}
          >
            {isLocked ? <Lucide.Unlock size={14} /> : <Lucide.Lock size={14} />}
            {isLocked ? "Unlock" : "Lock"}
          </ContextMenuItem>
          <ContextMenuItem
            className="text-[12px]"
            disabled={isHiddenByParent}
            onClick={handleVisibilityToggle}
          >
            {visible ? <Lucide.EyeOff size={14} /> : <Lucide.Eye size={14} />}
            {visible ? "Hide" : "Show"}
          </ContextMenuItem>

          <ContextMenuItem
            className="text-[12px]"
            onClick={handleDeleteSelected}
          >
            <Lucide.Trash size={14} />
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {childIds.length > 0 && isExpanded && (
        <Reorder.Group
          axis="y"
          values={[...reorder.orderedIds]}
          onReorder={reorder.handleReorder}
          className="m-0 flex list-none flex-col p-0"
          layoutScroll={false}
        >
          {reorder.orderedIds.map((childId) => (
            <DraggableNodeItem
              key={childId}
              nodeId={childId}
              depth={depth + 1}
              childOptions={childOptions}
              onDragEnd={reorder.handleDragEnd}
            />
          ))}
        </Reorder.Group>
      )}
    </>
  );
}

function LayerToggle({
  label,
  isActive,
  isInherited,
  activeIcon,
  idleIcon,
  onToggle,
}: LayerToggleProps) {
  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    onToggle();
  };

  if (isInherited) {
    return (
      <span className="flex size-5 items-center justify-center text-brand opacity-60">
        <DotIcon size={4} fill="currentColor" />
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isActive}
      title={label}
      onClick={handleClick}
      onDoubleClick={(event) => event.stopPropagation()}
      className={cn(
        "flex size-5 items-center justify-center rounded-[3px] hover:bg-gray-150 focus-visible:opacity-100 dark:hover:bg-gray-700",
        isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
      )}
    >
      {isActive ? activeIcon : idleIcon}
    </button>
  );
}

function LayerNameInput({ label, onCommit, onClose }: LayerNameInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const nextLabel = event.currentTarget.value.trim();
    if (nextLabel !== "" && nextLabel !== label) onCommit(nextLabel);
    onClose();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") event.currentTarget.value = label;
    if (event.key === "Enter" || event.key === "Escape") {
      event.currentTarget.blur();
    }
  };

  return (
    <input
      ref={inputRef}
      type="text"
      aria-label="Layer name"
      defaultValue={label}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      className="h-5 min-w-0 flex-1 rounded-[3px] border border-brand bg-bg px-1 text-[11px] text-text outline-none"
    />
  );
}

function DraggableNodeItem({
  nodeId,
  depth,
  childOptions,
  onDragEnd,
}: DraggableNodeItemProps) {
  const childDragControls = useDragControls();

  return (
    <Reorder.Item
      value={nodeId}
      dragListener={false}
      dragControls={childDragControls}
      onDragEnd={onDragEnd}
      style={{
        borderRadius: "4px",
        userSelect: "none",
      }}
      whileDrag={{
        scale: 1.02,
        boxShadow: "0px 3px 10px rgba(0,0,0,0.15)",
        zIndex: 1000,
        cursor: "grabbing",
      }}
    >
      <Nodes
        nodeId={nodeId}
        depth={depth}
        options={childOptions}
        dragControls={childDragControls}
      />
    </Reorder.Item>
  );
}

const ChevronDown = withStableMemo(Lucide.ChevronDown);
const ChevronRight = withStableMemo(Lucide.ChevronRight);
const DotIcon = withStableMemo(Lucide.Circle);
const Eye = withStableMemo(Lucide.Eye);
const EyeClosed = withStableMemo(Lucide.EyeOff);
const GripVertical = withStableMemo(Lucide.GripVertical);
const Lock = withStableMemo(Lucide.Lock);
const Unlock = withStableMemo(Lucide.Unlock);
