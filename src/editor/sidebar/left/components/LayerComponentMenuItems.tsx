import {
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from "@/components/ui/context-menu";
import * as Lucide from "lucide-react";
import { useTranslations } from "next-intl";
import {
  selectComponentIdOf,
  selectUsageInstances,
  selectUsagePages,
  type LayerComponentRole,
} from "../../../bridge/component-selectors";
import { useComponentActions } from "../../../bridge/useComponentActions";
import { useCoreSelector } from "../../../bridge/useCoreSelector";
import {
  CREATE_COMPONENT_SHORTCUT_LABEL,
  DETACH_INSTANCE_SHORTCUT_LABEL,
} from "../../../constants/shortcuts";

interface LayerComponentMenuItemsProps {
  readonly nodeId: string;
  readonly role: LayerComponentRole;
  readonly isFrame: boolean;
  readonly hasOverrides: boolean;
}

export function LayerComponentMenuItems({
  nodeId,
  role,
  isFrame,
  hasOverrides,
}: LayerComponentMenuItemsProps) {
  const t = useTranslations("editor.layers.menu");
  const tComponents = useTranslations("editor.components");
  const actions = useComponentActions();
  const componentId = useCoreSelector("doc", (snapshot) =>
    selectComponentIdOf(snapshot, nodeId),
  );
  const instances = useCoreSelector("doc", (snapshot) =>
    selectUsageInstances(snapshot, nodeId),
  );
  const pages = useCoreSelector("doc", (snapshot) =>
    selectUsagePages(snapshot, nodeId),
  );

  const handleCreate = () => {
    actions.createComponent(nodeId, tComponents("pageName"));
  };

  const handleAddVariant = () => {
    actions.addVariant(nodeId, {
      property: tComponents("variantProperty"),
      first: tComponents("variantDefault"),
      next: (position) => tComponents("variantValue", { position }),
    });
  };

  const handleGoTo = () => {
    if (componentId !== null) actions.goTo(componentId);
  };

  const handleRestore = () => {
    if (componentId !== null) actions.restore(componentId);
  };

  const detachItem = (
    <ContextMenuItem className="text-xs" onClick={() => actions.detach(nodeId)}>
      <Lucide.Unlink size={14} />
      {t("detachInstance")}
      <ContextMenuShortcut>
        {DETACH_INSTANCE_SHORTCUT_LABEL}
      </ContextMenuShortcut>
    </ContextMenuItem>
  );

  if (role === "none" && isFrame) {
    return (
      <>
        <ContextMenuSeparator />
        <ContextMenuItem className="text-xs" onClick={handleCreate}>
          <Lucide.Component size={14} />
          {t("createComponent")}
          <ContextMenuShortcut>
            {CREATE_COMPONENT_SHORTCUT_LABEL}
          </ContextMenuShortcut>
        </ContextMenuItem>
      </>
    );
  }

  if (role === "component") {
    return (
      <>
        <ContextMenuSeparator />
        <ContextMenuItem className="text-xs" onClick={handleAddVariant}>
          <Lucide.Plus size={14} />
          {t("addVariant")}
        </ContextMenuItem>
        <ContextMenuItem
          className="text-xs"
          disabled={instances === 0}
          onClick={() => actions.selectInstances(nodeId)}
        >
          <Lucide.Diamond size={14} />
          <span className="flex min-w-0 flex-col">
            <span className="whitespace-nowrap">{t("selectInstances")}</span>
            <span className="text-2xs whitespace-nowrap text-subtle">
              {tComponents("usage", { instances, pages })}
            </span>
          </span>
        </ContextMenuItem>
      </>
    );
  }

  if (role === "instance") {
    return (
      <>
        <ContextMenuSeparator />
        <ContextMenuItem className="text-xs" onClick={handleGoTo}>
          <Lucide.ArrowUpRight size={14} />
          {t("goToComponent")}
        </ContextMenuItem>
        <ContextMenuItem
          className="text-xs"
          disabled={!hasOverrides}
          onClick={() => actions.resetOverrides(nodeId, null)}
        >
          <Lucide.RotateCcw size={14} />
          {t("resetChanges")}
        </ContextMenuItem>
        {detachItem}
      </>
    );
  }

  if (role === "broken-instance") {
    return (
      <>
        <ContextMenuSeparator />
        <ContextMenuItem className="text-xs" onClick={handleRestore}>
          <Lucide.Undo2 size={14} />
          {tComponents("instance.restore")}
        </ContextMenuItem>
        {detachItem}
      </>
    );
  }

  if (role === "instance-child" && hasOverrides) {
    return (
      <ContextMenuItem
        className="text-xs"
        onClick={() => actions.resetLayer(nodeId)}
      >
        <Lucide.RotateCcw size={14} />
        {t("resetLayerChanges")}
      </ContextMenuItem>
    );
  }

  return null;
}
