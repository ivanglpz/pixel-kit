import { instanceChildId, parseNodeAddress } from "../core/components/address";
import {
  buildComponentIndex,
  findComponent,
  findComponentSet,
  type ComponentIndex,
} from "../core/components/index-components";
import type { ComponentCaches } from "../core/components/caches";
import { instanceLink, usageSummary } from "../core/components/library";
import { overridesAt } from "../core/components/overrides";
import type {
  OverridableProp,
  VariantProperty,
} from "../core/components/types";
import { getCurrentViewPage } from "../core/components/view-page";
import type { DocumentState, PageState } from "../core/document";
import { getNode } from "../core/document";
import { displayLabel } from "../core/labels";
import type { EditorSnapshot } from "../core/session";
import type { NodeKind } from "../core/types";
import { selectSelectedIds } from "./selectors";
import { useCoreSelector } from "./useCoreSelector";

export interface InstanceChange {
  readonly key: string;
  readonly layerId: string;
  readonly layerName: string;
  readonly layerKind: NodeKind;
  readonly path: string;
  readonly prop: OverridableProp;
}

export interface InstanceVariantRow {
  readonly property: string;
  readonly value: string;
  readonly values: readonly string[];
  readonly isMissing: boolean;
}

export interface VariantChipRow {
  readonly property: string;
  readonly values: readonly string[];
}

export type ComponentPanel =
  | { readonly kind: "none" }
  | {
      readonly kind: "instance";
      readonly instanceId: string;
      readonly componentId: string;
      readonly componentName: string;
      readonly variants: readonly InstanceVariantRow[];
      readonly changes: readonly InstanceChange[];
    }
  | {
      readonly kind: "broken";
      readonly instanceId: string;
      readonly componentId: string | null;
    }
  | {
      readonly kind: "instance-child";
      readonly nodeId: string;
      readonly instanceId: string;
      readonly instanceName: string;
      readonly overrideCount: number;
    }
  | {
      readonly kind: "component";
      readonly componentId: string;
      readonly name: string;
      readonly instances: number;
      readonly pages: number;
      readonly variants: readonly VariantChipRow[];
    };

const NONE: ComponentPanel = { kind: "none" };

function instanceChanges(
  view: PageState,
  instanceId: string,
  overrides: readonly {
    readonly path: string;
    readonly prop: OverridableProp;
  }[],
): readonly InstanceChange[] {
  const instance = getNode(view, instanceId);
  return overrides.flatMap((override): readonly InstanceChange[] => {
    const layerId =
      override.path === ""
        ? instanceId
        : instanceChildId(instanceId, override.path);
    const layer = getNode(view, layerId) ?? instance;
    if (layer === null) return [];
    return [
      {
        key: `${override.path}:${override.prop}`,
        layerId: layer.id,
        layerName: displayLabel(layer.props.label),
        layerKind: layer.kind,
        path: override.path,
        prop: override.prop,
      },
    ];
  });
}

function variantRows(
  properties: readonly VariantProperty[],
  current: readonly { readonly property: string; readonly value: string }[],
): readonly InstanceVariantRow[] {
  return properties.map((property) => {
    const value =
      current.find((entry) => entry.property === property.name)?.value ??
      property.defaultValue;
    return {
      property: property.name,
      value,
      values: property.values,
      isMissing: !property.values.includes(value),
    };
  });
}

function instancePanel(
  index: ComponentIndex,
  view: PageState,
  instanceId: string,
): ComponentPanel {
  const instance = getNode(view, instanceId);
  const ref = instance === null ? null : instance.props.instance;
  if (instance === null || ref === null) return NONE;
  const link = instanceLink(index, instance);
  if (link.kind === "broken") {
    return {
      kind: "broken",
      instanceId,
      componentId: link.tombstone === null ? null : link.tombstone.id,
    };
  }
  return {
    kind: "instance",
    instanceId,
    componentId: link.entry.id,
    componentName: link.set === null ? link.entry.name : link.set.name,
    variants:
      link.set === null
        ? []
        : variantRows(link.set.properties, link.entry.variant),
    changes: instanceChanges(view, instanceId, ref.overrides),
  };
}

function childPanel(
  view: PageState,
  nodeId: string,
  instanceId: string,
  path: string,
): ComponentPanel {
  const instance = getNode(view, instanceId);
  const ref = instance === null ? null : instance.props.instance;
  if (instance === null || ref === null) return NONE;
  return {
    kind: "instance-child",
    nodeId,
    instanceId,
    instanceName: displayLabel(instance.props.label),
    overrideCount: overridesAt(ref.overrides, path).length,
  };
}

function componentPanel(index: ComponentIndex, nodeId: string): ComponentPanel {
  const set = findComponentSet(index, nodeId);
  const entry = findComponent(index, nodeId);
  const usage = usageSummary(index, nodeId);
  if (set !== null && set.status === "active") {
    return {
      kind: "component",
      componentId: nodeId,
      name: set.name,
      instances: usage.instances,
      pages: usage.pages,
      variants: set.properties.map((property) => ({
        property: property.name,
        values: property.values,
      })),
    };
  }
  if (entry === null || entry.status !== "active") return NONE;
  const parentSet =
    entry.setId === null ? null : findComponentSet(index, entry.setId);
  return {
    kind: "component",
    componentId: nodeId,
    name: entry.name,
    instances: usage.instances,
    pages: usage.pages,
    variants:
      parentSet === null
        ? []
        : parentSet.properties.map((property) => ({
            property: property.name,
            values: property.values,
          })),
  };
}

function buildPanel(
  doc: DocumentState,
  caches: ComponentCaches,
  nodeId: string,
): ComponentPanel {
  const view = getCurrentViewPage(doc, caches);
  if (view === null) return NONE;
  const index = buildComponentIndex(doc, caches);
  const address = parseNodeAddress(nodeId);
  if (address.kind === "instance-child") {
    return childPanel(view, nodeId, address.instanceId, address.path);
  }
  const node = getNode(view, nodeId);
  if (node === null) return NONE;
  if (node.kind === "INSTANCE") return instancePanel(index, view, nodeId);
  return componentPanel(index, nodeId);
}

function selectPanelDoc(snapshot: EditorSnapshot): DocumentState {
  return snapshot.doc;
}

function selectPanelCaches(snapshot: EditorSnapshot): ComponentCaches {
  return snapshot.caches;
}

function selectHasInstanceChildSelected(snapshot: EditorSnapshot): boolean {
  return snapshot.selectedIds.some(
    (id) => parseNodeAddress(id).kind === "instance-child",
  );
}

function selectCanCreateComponent(snapshot: EditorSnapshot): boolean {
  if (snapshot.selectedIds.length !== 1) return false;
  const [nodeId] = snapshot.selectedIds;
  if (nodeId === undefined) return false;
  const view = getCurrentViewPage(snapshot.doc, snapshot.caches);
  const node = view === null ? null : getNode(view, nodeId);
  return (
    node !== null &&
    node.kind === "FRAME" &&
    node.props.component === null &&
    parseNodeAddress(nodeId).kind === "stored"
  );
}

export function useComponentPanel(): ComponentPanel {
  const doc = useCoreSelector("doc", selectPanelDoc);
  const caches = useCoreSelector("doc", selectPanelCaches);
  const selectedIds = useCoreSelector("selection", selectSelectedIds);
  const [selectedId] = selectedIds;
  return selectedIds.length === 1 && selectedId !== undefined
    ? buildPanel(doc, caches, selectedId)
    : NONE;
}

export function useHasInstanceChildSelected(): boolean {
  return useCoreSelector("selection", selectHasInstanceChildSelected);
}

export function useCanCreateComponent(): boolean {
  return useCoreSelector(["doc", "selection"], selectCanCreateComponent);
}
