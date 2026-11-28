import { iconsWithTools } from "@/editor/icons/tool-icons";
import { cn } from "@/lib/utils";
import { DragControls, Reorder, useDragControls } from "framer-motion";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import * as Lucide from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
import { Input } from "../components/input";
import { withStableMemo } from "../components/withStableMemo";
import { constants } from "../constants/color";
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
  options: LockInheritance;
  dragControls: DragControls;
}

interface DraggableNodeItemProps {
  nodeId: string;
  childOptions: LockInheritance;
  onDragEnd: () => void;
}

const NO_CHILD_IDS: readonly string[] = [];

function NodeLabelInput({ nodeId }: { nodeId: string }) {
  const updateNode = useUpdateNode(nodeId);
  const node = useNode(nodeId);

  const [isEditing, setIsEditing] = useState(false);

  if (node === null) return null;

  return (
    <div
      onDoubleClick={() => setIsEditing(true)}
      onBlur={() => setIsEditing(false)}
    >
      {isEditing ? (
        <Input.Text
          value={node.props.label}
          onChange={(label) => updateNode({ label })}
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
        <p className="text-[length:x-small] line-clamp-1">{node.props.label}</p>
      )}
    </div>
  );
}

export function Nodes({ nodeId, options, dragControls }: NodesProps) {
  const dispatch = useDispatch();
  const { select, toggleSelect, setTool } = useCoreActions();
  const updateNode = useUpdateNode(nodeId);
  const deleteSelected = useDeleteSelected();

  const [expandedManual, setExpandedManual] = useState<boolean | null>(null);
  const [isHovered, setIsHovered] = useState(false);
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
        inline: "nearest",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [isSelected, isExpanded]);

  if (node === null) return null;

  const { isLocked, visible, isComponent, sourceShapeId } = node.props;
  const tool = node.kind;
  const childIds = node.children;

  const { isLockedByParent, isHiddenByParent } = options;

  const childOptions: LockInheritance = {
    isLockedByParent: isLockedByParent || isLocked,
    isHiddenByParent: isHiddenByParent || !visible,
  };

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

  const handleLockToggle = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (isLockedByParent) return;
    updateNode({ isLocked: !isLocked });
  };

  const handleVisibilityToggle = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (isHiddenByParent) return;
    updateNode({ visible: !visible });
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
        <ContextMenuTrigger>
          <div
            ref={rowRef}
            id={nodeId + ` ${tool}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={cn(
              "text-text h-7.5 text-[length:small] list-none grid p-1.5 grid-cols-[15px_15px_15px_120px_50px] gap-1 flex-row items-center rounded-[4px] hover:bg-gray-100 hover:dark:bg-gray-800 cursor-pointer select-none w-60",
              isSelected ? "dark:bg-gray-600" : "dark:bg-transparent",
              isSelected ? "bg-gray-150" : "bg-transparent",
            )}
            onClick={handleSelect}
          >
            <div
              className="flex justify-center items-center cursor-grab active:cursor-grabbing"
              onPointerDown={handleDragStart}
            >
              <GripVertical size={14} opacity={isHovered ? 1 : 0.3} />
            </div>

            {tool === "FRAME" && childIds.length > 0 ? (
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  setExpandedManual(!isExpanded);
                }}
                className="border-none text-white cursor-pointer text-[length:small] rounded-[2px]"
              >
                {isExpanded ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
            ) : (
              <div></div>
            )}

            {iconsWithTools[tool]}
            <NodeLabelInput nodeId={nodeId} />

            <div className="grid grid-cols-2 justify-center items-center">
              <div className="flex justify-center items-center">
                {isLockedByParent ? (
                  <DotIcon
                    strokeWidth={8}
                    size={14}
                    color={constants.theme.colors.primary}
                  />
                ) : (
                  <>
                    {!isHovered && isLocked ? (
                      <Lock size={14} color={constants.theme.colors.primary} />
                    ) : null}

                    {isHovered ? (
                      <button onClick={handleLockToggle}>
                        {isLocked ? (
                          <Lock
                            size={14}
                            color={constants.theme.colors.primary}
                          />
                        ) : (
                          <Unlock size={14} />
                        )}
                      </button>
                    ) : null}
                  </>
                )}
              </div>

              <div className="flex justify-center items-center">
                {isHiddenByParent ? (
                  <DotIcon
                    strokeWidth={8}
                    size={14}
                    color={constants.theme.colors.primary}
                  />
                ) : (
                  <>
                    {!isHovered && !visible ? (
                      <EyeClosed
                        size={14}
                        color={constants.theme.colors.primary}
                      />
                    ) : null}

                    {isHovered ? (
                      <button onClick={handleVisibilityToggle}>
                        {visible ? (
                          <Eye size={14} />
                        ) : (
                          <EyeClosed
                            size={14}
                            color={constants.theme.colors.primary}
                          />
                        )}
                      </button>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="p-2 flex flex-col w-[210px] h-[260px] text-[12px]">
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
            disabled={isLockedByParent}
            onClick={() => {
              if (isLockedByParent) return;
              updateNode({ isLocked: !isLocked });
            }}
          >
            {isLocked ? <Lucide.Unlock size={14} /> : <Lucide.Lock size={14} />}
            {isLocked ? "Unlock" : "Lock"}
          </ContextMenuItem>
          <ContextMenuItem
            disabled={isHiddenByParent}
            onClick={() => {
              if (isHiddenByParent) return;
              updateNode({ visible: !visible });
            }}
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
          style={{
            display: "flex",
            flexDirection: "column",
            listStyle: "none",
            margin: 0,
            marginLeft: "20px",
            padding: 0,
          }}
          layoutScroll={false}
        >
          {reorder.orderedIds.map((childId) => (
            <DraggableNodeItem
              key={childId}
              nodeId={childId}
              childOptions={childOptions}
              onDragEnd={reorder.handleDragEnd}
            />
          ))}
        </Reorder.Group>
      )}
    </>
  );
}

function DraggableNodeItem({
  nodeId,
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
        borderRadius: "6px",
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
