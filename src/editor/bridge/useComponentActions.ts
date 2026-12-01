import type { OverrideKey, VariantValue } from "../core/components/types";
import type { Point } from "../core/types";
import {
  addComponentVariant,
  createComponent,
  createSelectedComponent,
  detachInstance,
  goToComponent,
  insertComponentAt,
  insertComponentAtViewCenter,
  resetInstanceOverrides,
  resetLayerOverrides,
  restoreComponent,
  selectInstancesOf,
  setInstanceVariant,
  swapInstance,
  type VariantLabels,
} from "./component-actions";
import { useCore } from "./CoreContext";

interface ComponentActions {
  readonly createComponent: (nodeId: string, pageName: string) => boolean;
  readonly createSelected: (pageName: string) => boolean;
  readonly addVariant: (componentId: string, labels: VariantLabels) => boolean;
  readonly insertAt: (componentId: string, at: Point) => boolean;
  readonly insertAtViewCenter: (componentId: string) => boolean;
  readonly detach: (instanceId: string) => boolean;
  readonly resetOverrides: (
    instanceId: string,
    keys: readonly OverrideKey[] | null,
  ) => boolean;
  readonly resetLayer: (nodeId: string) => boolean;
  readonly swap: (instanceId: string, componentId: string) => boolean;
  readonly setVariant: (instanceId: string, value: VariantValue) => boolean;
  readonly restore: (componentId: string) => boolean;
  readonly goTo: (componentId: string) => boolean;
  readonly selectInstances: (nodeId: string) => boolean;
}

export function useComponentActions(): ComponentActions {
  const core = useCore();

  return {
    createComponent: (nodeId, pageName) =>
      createComponent(core, nodeId, pageName),
    createSelected: (pageName) => createSelectedComponent(core, pageName),
    addVariant: (componentId, labels) =>
      addComponentVariant(core, componentId, labels),
    insertAt: (componentId, at) => insertComponentAt(core, componentId, at),
    insertAtViewCenter: (componentId) =>
      insertComponentAtViewCenter(core, componentId),
    detach: (instanceId) => detachInstance(core, instanceId),
    resetOverrides: (instanceId, keys) =>
      resetInstanceOverrides(core, instanceId, keys),
    resetLayer: (nodeId) => resetLayerOverrides(core, nodeId),
    swap: (instanceId, componentId) =>
      swapInstance(core, instanceId, componentId),
    setVariant: (instanceId, value) =>
      setInstanceVariant(core, instanceId, value),
    restore: (componentId) => restoreComponent(core, componentId),
    goTo: (componentId) => goToComponent(core, componentId),
    selectInstances: (nodeId) => selectInstancesOf(core, nodeId),
  };
}
