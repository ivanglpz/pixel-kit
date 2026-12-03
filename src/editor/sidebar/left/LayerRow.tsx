import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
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
import type { StoredNode } from "../../core/document";
import { useNode } from "../../bridge/useNode";
import { useUpdateNode } from "../../bridge/useUpdateNodes";
import { displayLabel } from "../../bridge/pure-core";
import { LAYER_INDENT_PX } from "../../utils/layer-tree";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import { useTranslations } from "next-intl";
import { DeleteComponentDialog } from "./components/DeleteComponentDialog";
import { LayerComponentMenuItems } from "./components/LayerComponentMenuItems";

interface LayerRowProps {
  readonly nodeId: string;
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly isExpanded: boolean;
  readonly isLockedByParent: boolean;
  readonly isHiddenByParent: boolean;
  readonly isDragging: boolean;
  readonly onToggleExpand: (nodeId: string, isExpanded: boolean) => void;
  readonly onDragStart: (nodeId: string, event: React.PointerEvent) => void;
}

interface LayerComponentInfo {
  readonly role: LayerComponentRole;
  readonly overrideKey: string;
  readonly instances: number;
  readonly pages: number;
}

interface LayerRowItemProps extends LayerRowProps {
  readonly node: StoredNode;
}

interface LayerRowCellsProps extends LayerRowItemProps {
  readonly info: LayerComponentInfo;
  readonly isRenaming: boolean;
  readonly onStopRenaming: () => void;
}

interface LayerRowMenuProps extends LayerRowItemProps {
  readonly info: LayerComponentInfo;
  readonly onRename: () => void;
}

interface LayerToggleProps {
  readonly label: string;
  readonly isActive: boolean;
  readonly isInherited: boolean;
  readonly activeIcon: ReactNode;
  readonly idleIcon: ReactNode;
  readonly onToggle: () => void;
}

const OVERRIDE_ROLES: readonly LayerComponentRole[] = [
  "instance",
  "broken-instance",
  "instance-child",
];

function hasLayerOverrides(role: LayerComponentRole, overrideKey: string) {
  return (
    parseOverrideProps(overrideKey).length > 0 && OVERRIDE_ROLES.includes(role)
  );
}

function isBrandLayer(role: LayerComponentRole, node: StoredNode) {
  const { isComponent, sourceShapeId } = node.props;
  return (
    role === "component" ||
    role === "instance" ||
    isComponent ||
    sourceShapeId !== null
  );
}

function layerRowClass(isSelected: boolean, isDragging: boolean) {
  return cn(
    "group flex h-7 w-full min-w-0 items-center overflow-hidden rounded-md pr-1 text-xs text-text select-none",
    isSelected ? "bg-selected" : "hover:bg-field-hover",
    isDragging && "opacity-50",
  );
}

function layerLabelClass(
  role: LayerComponentRole,
  isBrand: boolean,
  isDimmed: boolean,
) {
  return cn(
    "min-w-0 flex-1 truncate",
    isBrand ? "text-brand" : null,
    role === "broken-instance" ? "text-subtle" : null,
    isDimmed && "opacity-40",
  );
}

function useLayerComponentInfo(nodeId: string): LayerComponentInfo {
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

  return { role, overrideKey, instances, pages };
}

function useLayerSelect(nodeId: string) {
  const { select, toggleSelect, setTool } = useCoreActions();
  const isSelected = useCoreSelector("selection", (snapshot) =>
    isNodeSelected(snapshot, nodeId),
  );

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

  return { isSelected, handleSelect };
}

function useLayerToggles({
  nodeId,
  node,
  isLockedByParent,
  isHiddenByParent,
}: LayerRowItemProps) {
  const updateNode = useUpdateNode(nodeId);

  const toggleLock = () => {
    if (isLockedByParent) return;
    updateNode({ isLocked: !node.props.isLocked });
  };

  const toggleVisibility = () => {
    if (isHiddenByParent) return;
    updateNode({ visible: !node.props.visible });
  };

  return { toggleLock, toggleVisibility };
}

function useLayerDeletion(asksBeforeDelete: boolean) {
  const { setTool } = useCoreActions();
  const deleteSelected = useDeleteSelected();
  const [isOpen, setIsOpen] = useState(false);

  const request = () => {
    setTool("MOVE");
    if (asksBeforeDelete) {
      setIsOpen(true);
      return;
    }
    deleteSelected();
  };

  const confirm = () => {
    setIsOpen(false);
    deleteSelected();
  };

  return { isOpen, setIsOpen, request, confirm };
}

export function LayerRow(props: LayerRowProps) {
  const node = useNode(props.nodeId);

  if (node === null) return null;

  return <LayerRowItem {...props} node={node} />;
}

function LayerRowItem(props: LayerRowItemProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const info = useLayerComponentInfo(props.nodeId);
  const { isSelected, handleSelect } = useLayerSelect(props.nodeId);
  const { nodeId, depth, hasChildren, isExpanded, isDragging } = props;

  const startRename = () => {
    if (info.role !== "instance-child") setIsRenaming(true);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          id={nodeId + ` ${props.node.kind}`}
          role="treeitem"
          aria-level={depth + 1}
          aria-selected={isSelected}
          aria-expanded={hasChildren ? isExpanded : undefined}
          onClick={handleSelect}
          onDoubleClick={startRename}
          style={{ paddingLeft: depth * LAYER_INDENT_PX }}
          className={layerRowClass(isSelected, isDragging)}
        >
          <LayerRowCells
            {...props}
            info={info}
            isRenaming={isRenaming}
            onStopRenaming={() => setIsRenaming(false)}
          />
        </div>
      </ContextMenuTrigger>
      <LayerRowMenu {...props} info={info} onRename={startRename} />
    </ContextMenu>
  );
}

function LayerRowCells(props: LayerRowCellsProps) {
  const { nodeId, node, info, isHiddenByParent, onDragStart } = props;
  const isDimmed = isHiddenByParent || !node.props.visible;

  return (
    <>
      {info.role === "instance-child" ? (
        <span aria-hidden="true" className="w-3.5 shrink-0" />
      ) : (
        <LayerGrip onPointerDown={(event) => onDragStart(nodeId, event)} />
      )}
      <LayerExpandSlot {...props} />
      <span
        className={cn(
          "mr-1.5 flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5",
          isDimmed && "opacity-40",
        )}
      >
        <LayerIcon role={info.role} fallback={iconsWithTools[node.kind]} />
      </span>
      <LayerLabel {...props} isDimmed={isDimmed} />
      <LayerBadges {...props} />
    </>
  );
}

function LayerGrip({
  onPointerDown,
}: {
  readonly onPointerDown: (event: React.PointerEvent) => void;
}) {
  return (
    <span
      className="flex h-full w-3.5 shrink-0 cursor-grab items-center justify-center opacity-0 group-hover:opacity-50 active:cursor-grabbing"
      onPointerDown={onPointerDown}
    >
      <GripVertical size={12} />
    </span>
  );
}

function LayerExpandSlot({
  nodeId,
  hasChildren,
  isExpanded,
  onToggleExpand,
}: LayerRowCellsProps) {
  const tLayers = useTranslations("editor.layers");

  const handleExpandToggle = (event: React.MouseEvent) => {
    event.stopPropagation();
    onToggleExpand(nodeId, isExpanded);
  };

  return (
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
          {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </button>
      ) : null}
    </span>
  );
}

function LayerLabel(
  props: LayerRowCellsProps & { readonly isDimmed: boolean },
) {
  const t = useTranslations("editor.layers.menu");
  const updateNode = useUpdateNode(props.nodeId);
  const { node, info, isRenaming, isDimmed, onStopRenaming } = props;
  const text = displayLabel(node.props.label);

  if (isRenaming) {
    return (
      <InlineRenameInput
        label={text}
        ariaLabel={t("nameLabel")}
        onCommit={(label) => updateNode({ label })}
        onClose={onStopRenaming}
      />
    );
  }

  return (
    <span
      title={text}
      className={layerLabelClass(
        info.role,
        isBrandLayer(info.role, node),
        isDimmed,
      )}
    >
      {text}
    </span>
  );
}

function LayerBadges(props: LayerRowCellsProps) {
  const t = useTranslations("editor.layers.menu");
  const { toggleLock, toggleVisibility } = useLayerToggles(props);
  const { node, info, isLockedByParent, isHiddenByParent } = props;
  const { isLocked, visible } = node.props;

  return (
    <span className="ml-1 flex shrink-0 items-center gap-px">
      {hasLayerOverrides(info.role, info.overrideKey) ? (
        <LayerOverrideMarker overrideKey={info.overrideKey} />
      ) : null}
      <LayerToggle
        label={isLocked ? t("unlock") : t("lock")}
        isActive={isLocked}
        isInherited={isLockedByParent}
        activeIcon={<Lock size={12} />}
        idleIcon={<Unlock size={12} />}
        onToggle={toggleLock}
      />
      <LayerToggle
        label={visible ? t("hide") : t("show")}
        isActive={!visible}
        isInherited={isHiddenByParent}
        activeIcon={<EyeClosed size={12} />}
        idleIcon={<Eye size={12} />}
        onToggle={toggleVisibility}
      />
    </span>
  );
}

function LayerOverrideMarker({
  overrideKey,
}: {
  readonly overrideKey: string;
}) {
  const tLayers = useTranslations("editor.layers");
  const tProps = useTranslations("editor.components.props");
  const overrideProps = parseOverrideProps(overrideKey);
  const title = tLayers("instance.hasOverrides", {
    count: overrideProps.length,
    props: [...new Set(overrideProps)].map((prop) => tProps(prop)).join(", "),
  });

  return (
    <span
      role="img"
      title={title}
      aria-label={title}
      className="flex size-5 items-center justify-center"
    >
      <span className="size-1.5 rounded-full bg-brand" />
    </span>
  );
}

function LayerRowMenu(props: LayerRowMenuProps) {
  const deletion = useLayerDeletion(
    props.info.role === "component" && props.info.instances > 0,
  );
  const { node, info } = props;

  return (
    <>
      <LayerMenuContent {...props} onDelete={deletion.request} />
      <DeleteComponentDialog
        open={deletion.isOpen}
        name={displayLabel(node.props.label)}
        instances={info.instances}
        pages={info.pages}
        onOpenChange={deletion.setIsOpen}
        onConfirm={deletion.confirm}
      />
    </>
  );
}

function LayerMenuContent(
  props: LayerRowMenuProps & { readonly onDelete: () => void },
) {
  const t = useTranslations("editor.layers.menu");
  const { nodeId, node, info, onRename, onDelete } = props;
  const isInstanceChild = info.role === "instance-child";

  return (
    <ContextMenuContent
      className="w-44"
      onCloseAutoFocus={(event) => event.preventDefault()}
    >
      <ContextMenuItem
        className="text-xs"
        disabled={isInstanceChild}
        onClick={onRename}
      >
        <Lucide.Pencil size={14} />
        {t("rename")}
      </ContextMenuItem>
      <LayerComponentMenuItems
        nodeId={nodeId}
        role={info.role}
        isFrame={node.kind === "FRAME"}
        hasOverrides={hasLayerOverrides(info.role, info.overrideKey)}
      />
      <LayerStateMenuItems {...props} />
      <ContextMenuItem
        className="text-xs"
        variant="destructive"
        disabled={isInstanceChild}
        onClick={onDelete}
      >
        <Lucide.Trash size={14} />
        {info.role === "component" ? t("deleteComponent") : t("delete")}
      </ContextMenuItem>
    </ContextMenuContent>
  );
}

function LayerStateMenuItems(props: LayerRowMenuProps) {
  const t = useTranslations("editor.layers.menu");
  const { toggleLock, toggleVisibility } = useLayerToggles(props);
  const { node, isLockedByParent, isHiddenByParent } = props;
  const { isLocked, visible } = node.props;

  return (
    <>
      <ContextMenuItem
        className="text-xs"
        disabled={isLockedByParent}
        onClick={toggleLock}
      >
        {isLocked ? <Lucide.Unlock size={14} /> : <Lucide.Lock size={14} />}
        {isLocked ? t("unlock") : t("lock")}
      </ContextMenuItem>
      <ContextMenuItem
        className="text-xs"
        disabled={isHiddenByParent}
        onClick={toggleVisibility}
      >
        {visible ? <Lucide.EyeOff size={14} /> : <Lucide.Eye size={14} />}
        {visible ? t("hide") : t("show")}
      </ContextMenuItem>
    </>
  );
}

function LayerIcon({
  role,
  fallback,
}: {
  readonly role: LayerComponentRole;
  readonly fallback: ReactNode;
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
