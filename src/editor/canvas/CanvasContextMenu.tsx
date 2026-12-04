import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import * as Lucide from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import {
  selectAllSelectedHidden,
  selectAllSelectedLocked,
  selectHasInstanceChildSelected,
  selectSingleSelectedId,
  selectSingleSelectedIsFrame,
} from "../bridge/canvas-menu-selectors";
import { selectSelectedCount } from "../bridge/selectors";
import { useStore } from "@/hooks/useStore";
import {
  hasExpandedSide,
  type SidebarSide,
} from "../sidebar/layout/sidebar-layout";
import { sidebarLayoutStore } from "../sidebar/layout/sidebar-layout-store";
import { useCanvasZoom } from "../bridge/useCanvasZoom";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useUpdateSelected } from "../bridge/useUpdateNodes";
import { v4 as createId } from "uuid";
import { editorClipboard } from "../bridge/registry";
import { useCore } from "../bridge/CoreContext";
import { createCanvasMenuActions } from "../input/canvas-menu-actions";
import {
  hasLayerOverrides,
  LayerComponentMenuItems,
  useLayerComponentInfo,
} from "../sidebar/left/components/LayerComponentMenuItems";

interface CanvasContextMenuProps {
  readonly isReadOnly: boolean;
  readonly canEdit: boolean;
  readonly children: ReactNode;
}

interface CanvasMenuItemsProps {
  readonly isReadOnly: boolean;
  readonly canEdit: boolean;
}

const ITEM_CLASS = "text-xs";
const COPY_SHORTCUT_LABEL = "⌘C";
const CUT_SHORTCUT_LABEL = "⌘X";
const PASTE_SHORTCUT_LABEL = "⌘V";
const GROUP_SHORTCUT_LABEL = "⇧A";
const DELETE_SHORTCUT_LABEL = "⌫";
const FIT_SHORTCUT_LABEL = "⇧1";
const ALL_PANELS_SHORTCUT_LABEL = "⌘\\";
const SIDEBAR_SHORTCUT_LABELS: Record<SidebarSide, string> = {
  left: "⌥⌘1",
  right: "⌥⌘2",
};

function writeSystemClipboard(token: string) {
  navigator.clipboard.writeText(token).catch(() => undefined);
}

function useCanvasMenuActions(isReadOnly: boolean) {
  const core = useCore();
  return createCanvasMenuActions(core, {
    createId,
    isReadOnly,
    clipboard: editorClipboard,
    writeSystemClipboard,
  });
}

function useSelectUnderPointer(isReadOnly: boolean) {
  const actions = useCanvasMenuActions(isReadOnly);

  return (event: React.MouseEvent<HTMLElement>) =>
    actions.contextMenuAt(event.nativeEvent, event.currentTarget);
}

export function CanvasContextMenu({
  isReadOnly,
  canEdit,
  children,
}: CanvasContextMenuProps) {
  const selectUnderPointer = useSelectUnderPointer(isReadOnly);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild onContextMenu={selectUnderPointer}>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent
        className="w-60"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <CanvasMenuItems isReadOnly={isReadOnly} canEdit={canEdit} />
      </ContextMenuContent>
    </ContextMenu>
  );
}

function CanvasMenuItems({ isReadOnly, canEdit }: CanvasMenuItemsProps) {
  const count = useCoreSelector("selection", selectSelectedCount);

  if (isReadOnly) return <ViewMenuItems />;
  if (count === 0) return <EmptyMenuItems />;
  return <SelectionMenuItems canEdit={canEdit} />;
}

function ViewMenuItems() {
  return (
    <>
      <SelectAllItem />
      <ContextMenuSeparator />
      <ZoomMenuItems />
      <ContextMenuSeparator />
      <SidebarMenuItems />
    </>
  );
}

function EmptyMenuItems() {
  return (
    <>
      <PasteItem />
      <ContextMenuSeparator />
      <SelectAllItem />
      <ContextMenuSeparator />
      <ZoomMenuItems />
      <ContextMenuSeparator />
      <SidebarMenuItems />
    </>
  );
}

function SelectionMenuItems({ canEdit }: { readonly canEdit: boolean }) {
  const isStructureLocked = useCoreSelector(
    "doc",
    selectHasInstanceChildSelected,
  );

  return (
    <>
      <ClipboardMenuItems isStructureLocked={isStructureLocked} />
      <ContextMenuSeparator />
      <StructureMenuItems isStructureLocked={isStructureLocked} />
      <ContextMenuSeparator />
      <StateMenuItems />
      {canEdit ? <ComponentMenuItems /> : null}
      <ContextMenuSeparator />
      <DeleteItem isStructureLocked={isStructureLocked} />
    </>
  );
}

function ClipboardMenuItems({
  isStructureLocked,
}: {
  readonly isStructureLocked: boolean;
}) {
  const t = useTranslations("editor.canvas.menu");
  const actions = useCanvasMenuActions(false);

  return (
    <>
      <ContextMenuItem className={ITEM_CLASS} onClick={actions.copy}>
        <Lucide.Copy size={14} />
        {t("copy")}
        <ContextMenuShortcut>{COPY_SHORTCUT_LABEL}</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem
        className={ITEM_CLASS}
        disabled={isStructureLocked}
        onClick={actions.cut}
      >
        <Lucide.Scissors size={14} />
        {t("cut")}
        <ContextMenuShortcut>{CUT_SHORTCUT_LABEL}</ContextMenuShortcut>
      </ContextMenuItem>
      <PasteItem />
    </>
  );
}

function PasteItem() {
  const t = useTranslations("editor.canvas.menu");
  const actions = useCanvasMenuActions(false);

  return (
    <ContextMenuItem
      className={ITEM_CLASS}
      disabled={!actions.canPaste()}
      onClick={actions.paste}
    >
      <Lucide.ClipboardPaste size={14} />
      {t("paste")}
      <ContextMenuShortcut>{PASTE_SHORTCUT_LABEL}</ContextMenuShortcut>
    </ContextMenuItem>
  );
}

function StructureMenuItems({
  isStructureLocked,
}: {
  readonly isStructureLocked: boolean;
}) {
  const t = useTranslations("editor.canvas.menu");
  const actions = useCanvasMenuActions(false);

  return (
    <>
      <ContextMenuItem
        className={ITEM_CLASS}
        disabled={isStructureLocked}
        onClick={actions.duplicate}
      >
        <Lucide.CopyPlus size={14} />
        {t("duplicate")}
      </ContextMenuItem>
      <ContextMenuItem
        className={ITEM_CLASS}
        disabled={isStructureLocked}
        onClick={actions.group}
      >
        <Lucide.Group size={14} />
        {t("group")}
        <ContextMenuShortcut>{GROUP_SHORTCUT_LABEL}</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ArrangeMenuItems isStructureLocked={isStructureLocked} />
    </>
  );
}

function ArrangeMenuItems({
  isStructureLocked,
}: {
  readonly isStructureLocked: boolean;
}) {
  const t = useTranslations("editor.canvas.menu");
  const actions = useCanvasMenuActions(false);

  return (
    <>
      <ContextMenuItem
        className={ITEM_CLASS}
        disabled={isStructureLocked}
        onClick={() => actions.arrange("front")}
      >
        <Lucide.BringToFront size={14} />
        {t("bringToFront")}
      </ContextMenuItem>
      <ContextMenuItem
        className={ITEM_CLASS}
        disabled={isStructureLocked}
        onClick={() => actions.arrange("back")}
      >
        <Lucide.SendToBack size={14} />
        {t("sendToBack")}
      </ContextMenuItem>
    </>
  );
}

function StateMenuItems() {
  const t = useTranslations("editor.canvas.menu");
  const updateSelected = useUpdateSelected();
  const isLocked = useCoreSelector("doc", selectAllSelectedLocked);
  const isHidden = useCoreSelector("doc", selectAllSelectedHidden);

  return (
    <>
      <ContextMenuItem
        className={ITEM_CLASS}
        onClick={() => updateSelected({ isLocked: !isLocked })}
      >
        {isLocked ? <Lucide.Unlock size={14} /> : <Lucide.Lock size={14} />}
        {isLocked ? t("unlock") : t("lock")}
      </ContextMenuItem>
      <ContextMenuItem
        className={ITEM_CLASS}
        onClick={() => updateSelected({ visible: isHidden })}
      >
        {isHidden ? <Lucide.Eye size={14} /> : <Lucide.EyeOff size={14} />}
        {isHidden ? t("show") : t("hide")}
      </ContextMenuItem>
    </>
  );
}

function ComponentMenuItems() {
  const nodeId = useCoreSelector("selection", selectSingleSelectedId);

  if (nodeId === null) return null;
  return <SingleComponentMenuItems nodeId={nodeId} />;
}

function SingleComponentMenuItems({ nodeId }: { readonly nodeId: string }) {
  const info = useLayerComponentInfo(nodeId);
  const isFrame = useCoreSelector("doc", selectSingleSelectedIsFrame);

  return (
    <LayerComponentMenuItems
      nodeId={nodeId}
      role={info.role}
      isFrame={isFrame}
      hasOverrides={hasLayerOverrides(info.role, info.overrideKey)}
    />
  );
}

function DeleteItem({
  isStructureLocked,
}: {
  readonly isStructureLocked: boolean;
}) {
  const t = useTranslations("editor.canvas.menu");
  const actions = useCanvasMenuActions(false);

  return (
    <ContextMenuItem
      className={ITEM_CLASS}
      variant="destructive"
      disabled={isStructureLocked}
      onClick={actions.deleteSelection}
    >
      <Lucide.Trash size={14} />
      {t("delete")}
      <ContextMenuShortcut>{DELETE_SHORTCUT_LABEL}</ContextMenuShortcut>
    </ContextMenuItem>
  );
}

function SelectAllItem() {
  const t = useTranslations("editor.canvas.menu");
  const actions = useCanvasMenuActions(true);

  return (
    <ContextMenuItem className={ITEM_CLASS} onClick={actions.selectAll}>
      <Lucide.BoxSelect size={14} />
      {t("selectAll")}
    </ContextMenuItem>
  );
}

function ZoomMenuItems() {
  const t = useTranslations("editor.canvas.menu");
  const zoom = useCanvasZoom();

  return (
    <>
      <ContextMenuItem
        className={ITEM_CLASS}
        onClick={() => zoom.zoomStep("in")}
      >
        <Lucide.ZoomIn size={14} />
        {t("zoomIn")}
      </ContextMenuItem>
      <ContextMenuItem
        className={ITEM_CLASS}
        onClick={() => zoom.zoomStep("out")}
      >
        <Lucide.ZoomOut size={14} />
        {t("zoomOut")}
      </ContextMenuItem>
      <ContextMenuItem className={ITEM_CLASS} onClick={zoom.fit}>
        <Lucide.Maximize size={14} />
        {t("zoomToFit")}
        <ContextMenuShortcut>{FIT_SHORTCUT_LABEL}</ContextMenuShortcut>
      </ContextMenuItem>
    </>
  );
}

function SidebarMenuItems() {
  return (
    <>
      <SideSidebarItems />
      <AllPanelsItem />
    </>
  );
}

function SideSidebarItems() {
  const t = useTranslations("editor.canvas.menu");
  const layout = useStore(sidebarLayoutStore);

  return (
    <>
      <ContextMenuItem
        className={ITEM_CLASS}
        onClick={() => sidebarLayoutStore.toggle("left")}
      >
        <Lucide.PanelLeft size={14} />
        {layout.left === "expanded"
          ? t("minimizeLeftSidebar")
          : t("showLeftSidebar")}
        <ContextMenuShortcut>
          {SIDEBAR_SHORTCUT_LABELS.left}
        </ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem
        className={ITEM_CLASS}
        onClick={() => sidebarLayoutStore.toggle("right")}
      >
        <Lucide.PanelRight size={14} />
        {layout.right === "expanded"
          ? t("minimizeRightSidebar")
          : t("showRightSidebar")}
        <ContextMenuShortcut>
          {SIDEBAR_SHORTCUT_LABELS.right}
        </ContextMenuShortcut>
      </ContextMenuItem>
    </>
  );
}

function AllPanelsItem() {
  const t = useTranslations("editor.canvas.menu");
  const layout = useStore(sidebarLayoutStore);

  return (
    <ContextMenuItem
      className={ITEM_CLASS}
      onClick={sidebarLayoutStore.toggleBoth}
    >
      <Lucide.PanelsTopLeft size={14} />
      {hasExpandedSide(layout) ? t("minimizeAllPanels") : t("showAllPanels")}
      <ContextMenuShortcut>{ALL_PANELS_SHORTCUT_LABEL}</ContextMenuShortcut>
    </ContextMenuItem>
  );
}
