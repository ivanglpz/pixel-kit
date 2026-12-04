import {
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from "@/components/ui/context-menu";
import * as Lucide from "lucide-react";
import { useTranslations } from "next-intl";
import {
  parseOverrideProps,
  selectComponentIdOf,
  selectLayerComponentRole,
  selectLayerOverrideProps,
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

export interface LayerComponentInfo {
  readonly role: LayerComponentRole;
  readonly overrideKey: string;
  readonly instances: number;
  readonly pages: number;
}

const OVERRIDE_ROLES: readonly LayerComponentRole[] = [
  "instance",
  "broken-instance",
  "instance-child",
];

export function hasLayerOverrides(
  role: LayerComponentRole,
  overrideKey: string,
) {
  return (
    parseOverrideProps(overrideKey).length > 0 && OVERRIDE_ROLES.includes(role)
  );
}

export function useLayerComponentInfo(nodeId: string): LayerComponentInfo {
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

interface NodeMenuItemsProps {
  readonly nodeId: string;
}

interface LayerComponentMenuItemsProps {
  readonly nodeId: string;
  readonly role: LayerComponentRole;
  readonly isFrame: boolean;
  readonly hasOverrides: boolean;
}

export function LayerComponentMenuItems(props: LayerComponentMenuItemsProps) {
  const { nodeId, role, isFrame, hasOverrides } = props;

  if (role === "none" && isFrame) return <FrameMenuItems nodeId={nodeId} />;
  if (role === "component") return <ComponentMenuItems nodeId={nodeId} />;
  if (role === "instance") {
    return <InstanceMenuItems nodeId={nodeId} hasOverrides={hasOverrides} />;
  }
  if (role === "broken-instance") return <BrokenMenuItems nodeId={nodeId} />;
  if (role === "instance-child" && hasOverrides) {
    return <InstanceChildMenuItem nodeId={nodeId} />;
  }
  return null;
}

function FrameMenuItems({ nodeId }: NodeMenuItemsProps) {
  const t = useTranslations("editor.layers.menu");
  const tComponents = useTranslations("editor.components");
  const actions = useComponentActions();

  const handleCreate = () => {
    actions.createComponent(nodeId, tComponents("pageName"));
  };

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

function ComponentMenuItems({ nodeId }: NodeMenuItemsProps) {
  const t = useTranslations("editor.layers.menu");
  const tComponents = useTranslations("editor.components");
  const actions = useComponentActions();
  const instances = useCoreSelector("doc", (snapshot) =>
    selectUsageInstances(snapshot, nodeId),
  );
  const pages = useCoreSelector("doc", (snapshot) =>
    selectUsagePages(snapshot, nodeId),
  );

  const handleAddVariant = () => {
    actions.addVariant(nodeId, {
      property: tComponents("variantProperty"),
      first: tComponents("variantDefault"),
      next: (position) => tComponents("variantValue", { position }),
    });
  };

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

function InstanceMenuItems({
  nodeId,
  hasOverrides,
}: NodeMenuItemsProps & { readonly hasOverrides: boolean }) {
  const t = useTranslations("editor.layers.menu");
  const actions = useComponentActions();
  const componentId = useCoreSelector("doc", (snapshot) =>
    selectComponentIdOf(snapshot, nodeId),
  );

  const handleGoTo = () => {
    if (componentId !== null) actions.goTo(componentId);
  };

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
      <DetachMenuItem nodeId={nodeId} />
    </>
  );
}

function BrokenMenuItems({ nodeId }: NodeMenuItemsProps) {
  const tComponents = useTranslations("editor.components");
  const actions = useComponentActions();
  const componentId = useCoreSelector("doc", (snapshot) =>
    selectComponentIdOf(snapshot, nodeId),
  );

  const handleRestore = () => {
    if (componentId !== null) actions.restore(componentId);
  };

  return (
    <>
      <ContextMenuSeparator />
      <ContextMenuItem className="text-xs" onClick={handleRestore}>
        <Lucide.Undo2 size={14} />
        {tComponents("instance.restore")}
      </ContextMenuItem>
      <DetachMenuItem nodeId={nodeId} />
    </>
  );
}

function DetachMenuItem({ nodeId }: NodeMenuItemsProps) {
  const t = useTranslations("editor.layers.menu");
  const actions = useComponentActions();

  return (
    <ContextMenuItem className="text-xs" onClick={() => actions.detach(nodeId)}>
      <Lucide.Unlink size={14} />
      {t("detachInstance")}
      <ContextMenuShortcut>
        {DETACH_INSTANCE_SHORTCUT_LABEL}
      </ContextMenuShortcut>
    </ContextMenuItem>
  );
}

function InstanceChildMenuItem({ nodeId }: NodeMenuItemsProps) {
  const t = useTranslations("editor.layers.menu");
  const actions = useComponentActions();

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
