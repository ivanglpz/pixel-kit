import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { FEATURES } from "@/config/features";
import { iconsWithTools } from "@/editor/toolbar/tool-icons";
import { cn } from "@/lib/utils";
import * as Lucide from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  parseOverrideProps,
  selectLayerComponentRole,
  selectLayerOverrideProps,
  selectUsageInstances,
  selectUsagePages,
  type LayerComponentRole,
} from "../../bridge/component-selectors";
import { isNodeSelected } from "../../bridge/selectors";
import { useCoreActions } from "../../bridge/useCoreActions";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useDeleteSelected } from "../../bridge/useDeleteSelected";
import { useNode } from "../../bridge/useNode";
import { useUpdateNode } from "../../bridge/useUpdateNodes";
import { displayLabel } from "../../bridge/pure-core";
import { LAYER_INDENT_PX } from "../../utils/layer-tree";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import { useTranslations } from "next-intl";
import { DeleteComponentDialog } from "./components/DeleteComponentDialog";
import { LayerComponentMenuItems } from "./components/LayerComponentMenuItems";

interface LayerRowProps {
  nodeId: string;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
  isLockedByParent: boolean;
  isHiddenByParent: boolean;
  isDragging: boolean;
  onToggleExpand: (nodeId: string, isExpanded: boolean) => void;
  onDragStart: (nodeId: string, event: React.PointerEvent) => void;
}

interface LayerToggleProps {
  label: string;
  isActive: boolean;
  isInherited: boolean;
  activeIcon: ReactNode;
  idleIcon: ReactNode;
  onToggle: () => void;
}

export function LayerRow({
  nodeId,
  depth,
  hasChildren,
  isExpanded,
  isLockedByParent,
  isHiddenByParent,
  isDragging,
  onToggleExpand,
  onDragStart,
}: LayerRowProps) {
  const tLayers = useTranslations("editor.layers");
  const tProps = useTranslations("editor.components.props");
  const t = useTranslations("editor.layers.menu");
  const { select, toggleSelect, setTool } = useCoreActions();
  const updateNode = useUpdateNode(nodeId);
  const deleteSelected = useDeleteSelected();

  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const node = useNode(nodeId);
  const isSelected = useCoreSelector("selection", (snapshot) =>
    isNodeSelected(snapshot, nodeId),
  );
  const role = useCoreSelector("doc", (snapshot) =>
    selectLayerComponentRole(snapshot, nodeId),
  );
  const overrideKey = useCoreSelector("doc", (snapshot) =>
    selectLayerOverrideProps(snapshot, nodeId),
  );
  const instances = useCoreSelector("doc", (snapshot) =>
    selectUsageInstances(snapshot, nodeId),
  );
  const pages = useCoreSelector("doc", (snapshot) =>
    selectUsagePages(snapshot, nodeId),
  );

  if (node === null) return null;

  const { label, isLocked, visible, isComponent, sourceShapeId } = node.props;
  const tool = node.kind;
  const isDimmed = isHiddenByParent || !visible;
  const isInstanceChild = role === "instance-child";
  const overrideProps = parseOverrideProps(overrideKey);
  const hasOverrides =
    overrideProps.length > 0 &&
    (role === "instance" ||
      role === "broken-instance" ||
      role === "instance-child");
  const overrideTitle = tLayers("instance.hasOverrides", {
    count: overrideProps.length,
    props: [...new Set(overrideProps)].map((prop) => tProps(prop)).join(", "),
  });
  const isBrand =
    role === "component" ||
    role === "instance" ||
    isComponent ||
    sourceShapeId !== null;
  const asksBeforeDelete = role === "component" && instances > 0;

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
    onToggleExpand(nodeId, isExpanded);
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
    if (asksBeforeDelete && FEATURES.designComponents) {
      setIsDeleteDialogOpen(true);
      return;
    }
    deleteSelected();
  };

  const handleConfirmDelete = () => {
    setIsDeleteDialogOpen(false);
    deleteSelected();
  };

  const handleDragStart = (event: React.PointerEvent) => {
    onDragStart(nodeId, event);
  };

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            id={nodeId + ` ${tool}`}
            role="treeitem"
            aria-level={depth + 1}
            aria-selected={isSelected}
            aria-expanded={hasChildren ? isExpanded : undefined}
            onClick={handleSelect}
            onDoubleClick={() => {
              if (!isInstanceChild) setIsRenaming(true);
            }}
            style={{ paddingLeft: depth * LAYER_INDENT_PX }}
            className={cn(
              "group flex h-7 w-full min-w-0 items-center overflow-hidden rounded-md pr-1 text-xs text-text select-none",
              isSelected ? "bg-selected" : "hover:bg-field-hover",
              isDragging && "opacity-50",
            )}
          >
            {isInstanceChild ? (
              <span aria-hidden="true" className="w-3.5 shrink-0" />
            ) : (
              <span
                className="flex h-full w-3.5 shrink-0 cursor-grab items-center justify-center opacity-0 group-hover:opacity-50 active:cursor-grabbing"
                onPointerDown={handleDragStart}
              >
                <GripVertical size={12} />
              </span>
            )}

            <span className="flex size-4 shrink-0 items-center justify-center">
              {hasChildren ? (
                <button
                  type="button"
                  aria-label={tLayers(isExpanded ? "collapse" : "expand")}
                  aria-expanded={isExpanded}
                  onClick={handleExpandToggle}
                  onDoubleClick={(event) => event.stopPropagation()}
                  className="flex size-4 items-center justify-center rounded-sm opacity-60 hover:opacity-100"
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
              <LayerIcon role={role} fallback={iconsWithTools[tool]} />
            </span>

            {isRenaming ? (
              <InlineRenameInput
                label={displayLabel(label)}
                ariaLabel={t("nameLabel")}
                onCommit={handleRename}
                onClose={() => setIsRenaming(false)}
              />
            ) : (
              <span
                title={displayLabel(label)}
                className={cn(
                  "min-w-0 flex-1 truncate",
                  isBrand ? "text-brand" : null,
                  role === "broken-instance" ? "text-subtle" : null,
                  isDimmed && "opacity-40",
                )}
              >
                {displayLabel(label)}
              </span>
            )}

            <span className="ml-1 flex shrink-0 items-center gap-px">
              {hasOverrides ? (
                <span
                  role="img"
                  title={overrideTitle}
                  aria-label={overrideTitle}
                  className="flex size-5 items-center justify-center"
                >
                  <span className="size-1.5 rounded-full bg-brand" />
                </span>
              ) : null}
              <LayerToggle
                label={isLocked ? t("unlock") : t("lock")}
                isActive={isLocked}
                isInherited={isLockedByParent}
                activeIcon={<Lock size={12} />}
                idleIcon={<Unlock size={12} />}
                onToggle={handleLockToggle}
              />
              <LayerToggle
                label={visible ? t("hide") : t("show")}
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
          className="w-44"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <ContextMenuItem
            className="text-xs"
            disabled={isInstanceChild}
            onClick={() => setIsRenaming(true)}
          >
            <Lucide.Pencil size={14} />
            {t("rename")}
          </ContextMenuItem>
          {FEATURES.designComponents ? (
            <LayerComponentMenuItems
              nodeId={nodeId}
              role={role}
              isFrame={tool === "FRAME"}
              hasOverrides={hasOverrides}
            />
          ) : null}
          {!FEATURES.designComponents && !sourceShapeId ? (
            <ContextMenuItem
              className="text-xs"
              onClick={() => {
                updateNode({ isComponent: !isComponent });
              }}
            >
              <Lucide.Boxes size={14} />
              {isComponent ? t("detachComponent") : t("createComponent")}
            </ContextMenuItem>
          ) : null}
          {!FEATURES.designComponents && sourceShapeId ? (
            <ContextMenuItem
              className="text-xs"
              onClick={() => {
                updateNode({ sourceShapeId: null });
              }}
            >
              <Lucide.Unlink size={14} />
              {t("detachInstance")}
            </ContextMenuItem>
          ) : null}

          <ContextMenuItem
            className="text-xs"
            disabled={isLockedByParent}
            onClick={handleLockToggle}
          >
            {isLocked ? <Lucide.Unlock size={14} /> : <Lucide.Lock size={14} />}
            {isLocked ? t("unlock") : t("lock")}
          </ContextMenuItem>
          <ContextMenuItem
            className="text-xs"
            disabled={isHiddenByParent}
            onClick={handleVisibilityToggle}
          >
            {visible ? <Lucide.EyeOff size={14} /> : <Lucide.Eye size={14} />}
            {visible ? t("hide") : t("show")}
          </ContextMenuItem>

          <ContextMenuItem
            className="text-xs"
            variant="destructive"
            disabled={isInstanceChild}
            onClick={handleDeleteSelected}
          >
            <Lucide.Trash size={14} />
            {role === "component" && FEATURES.designComponents
              ? t("deleteComponent")
              : t("delete")}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <DeleteComponentDialog
        open={isDeleteDialogOpen}
        name={displayLabel(label)}
        instances={instances}
        pages={pages}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}

function LayerIcon({
  role,
  fallback,
}: {
  role: LayerComponentRole;
  fallback: ReactNode;
}) {
  if (role === "component") {
    return <Lucide.Component className="text-brand" />;
  }
  if (role === "instance") {
    return <Lucide.Diamond className="text-brand" />;
  }
  if (role === "broken-instance") {
    return (
      <span className="relative flex size-3.5 items-center justify-center">
        <Lucide.Diamond className="text-subtle" />
        <Lucide.CircleAlert className="absolute -right-0.5 -bottom-0.5 !size-2.5 text-destructive" />
      </span>
    );
  }
  return fallback;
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
        "flex size-5 items-center justify-center rounded-sm hover:bg-field-hover focus-visible:opacity-100",
        isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
      )}
    >
      {isActive ? activeIcon : idleIcon}
    </button>
  );
}

const ChevronDown = Lucide.ChevronDown;
const ChevronRight = Lucide.ChevronRight;
const DotIcon = Lucide.Circle;
const Eye = Lucide.Eye;
const EyeClosed = Lucide.EyeOff;
const GripVertical = Lucide.GripVertical;
const Lock = Lucide.Lock;
const Unlock = Lucide.Unlock;
