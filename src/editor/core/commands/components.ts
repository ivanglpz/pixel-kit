import {
  componentLayers,
  resolveInstance,
} from "../components/resolve-instance";
import { checkInstancePlacement } from "../components/cycles";
import {
  freshComponentIndex,
  componentNode,
  findComponent,
  findVariant,
  type ComponentIndex,
} from "../components/index-components";
import { materializeInstance } from "../components/materialize";
import {
  isSameKey,
  mergeOverrides,
  remapOverrides,
} from "../components/overrides";
import { createComponentCaches } from "../components/caches";
import { syncPageInstances } from "../components/sync-instances";
import type {
  ComponentRole,
  InstanceOverride,
  InstanceRef,
  VariantValue,
} from "../components/types";
import {
  getNode,
  getPage,
  type DocumentState,
  type NodeRecord,
  type PageState,
  type StoredNode,
} from "../document";
import { DEFAULT_NODE_PROPS } from "../factory";
import { COMPONENTS_SCHEMA_VERSION } from "../migrations";
import { collectSubtreeIds, insertAllAt, treeToRecords } from "../tree";
import type { NodeProps, NodeTree } from "../types";
import { createNode } from "./create-node";
import {
  childrenOf,
  finishEdit,
  putNode,
  putNodes,
  replaceChildren,
  startEdit,
} from "./edit";
import {
  rejected,
  type AddVariantCommand,
  type CommandResult,
  type DetachInstanceCommand,
  type EnsureComponentsPageCommand,
  type InsertInstanceCommand,
  type MakeComponentCommand,
  type ResetOverridesCommand,
  type RestoreComponentCommand,
  type SetInstanceVariantCommand,
  type SetOverridesCommand,
  type SwapInstanceCommand,
  type SyncInstancesCommand,
} from "./types";

const SET_GAP = 16;
const SET_STROKE = "#a3a3a3";
const DEFAULT_SCALE = { x: 1, y: 1 };
const DEFAULT_POSITION = { x: 0, y: 0 };

function withSchema(result: CommandResult): CommandResult {
  if (result.kind === "rejected") return result;
  return result.doc.schemaVersion >= COMPONENTS_SCHEMA_VERSION
    ? result
    : {
        ...result,
        doc: { ...result.doc, schemaVersion: COMPONENTS_SCHEMA_VERSION },
      };
}

function withRole(node: StoredNode, component: ComponentRole): NodeRecord {
  return { ...node, props: { ...node.props, component } };
}

function withInstance(node: StoredNode, instance: InstanceRef): NodeRecord {
  return { ...node, props: { ...node.props, instance } };
}

function findInstance(page: PageState, instanceId: string): StoredNode | null {
  const node = getNode(page, instanceId);
  return node !== null &&
    node.kind === "INSTANCE" &&
    node.props.instance !== null
    ? node
    : null;
}

export function makeComponent(
  doc: DocumentState,
  command: MakeComponentCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const node = getNode(page, command.nodeId);
  if (node === null) return rejected("unknown-node");
  if (node.kind !== "FRAME" || node.props.component !== null) {
    return rejected("not-a-frame");
  }
  return withSchema(
    finishEdit(
      doc,
      putNode(
        startEdit(page),
        withRole(node, { kind: "component", status: "active", variant: [] }),
      ),
    ),
  );
}

export function ensureComponentsPage(
  doc: DocumentState,
  command: EnsureComponentsPageCommand,
): CommandResult {
  if (doc.pages.some((page) => page.role === "components")) {
    return { kind: "ok", doc, changed: [] };
  }
  if (getPage(doc, command.pageId) !== null) return rejected("duplicate-id");
  const page: PageState = {
    id: command.pageId,
    status: "loaded",
    name: command.name,
    color: command.color,
    isVisible: true,
    viewport: { scale: DEFAULT_SCALE, position: DEFAULT_POSITION },
    variableModeId: null,
    role: "components",
    rootIds: [],
    nodes: {},
  };
  return withSchema({
    kind: "ok",
    doc: { ...doc, pages: [page, ...doc.pages], version: doc.version + 1 },
    changed: [],
  });
}

function cloneVariant(
  page: PageState,
  sourceId: string,
  idMap: Readonly<Record<string, string>>,
  parentId: string,
  variant: readonly VariantValue[],
  dx: number,
): readonly NodeRecord[] | null {
  const ids = collectSubtreeIds(page, sourceId);
  if (!ids.every((id) => Object.hasOwn(idMap, id))) return null;
  return ids.flatMap((id) => {
    const node = getNode(page, id);
    if (node === null) return [];
    const isTop = id === sourceId;
    const mappedParentId = node.parentId === null ? null : idMap[node.parentId];
    const clonedId = idMap[id];
    const clonedParentId = isTop ? parentId : mappedParentId;
    if (clonedId === undefined || clonedParentId === undefined) return [];
    return [
      {
        id: clonedId,
        kind: node.kind,
        parentId: clonedParentId,
        children: node.children.flatMap((childId) => {
          const clonedChildId = idMap[childId];
          return clonedChildId === undefined ? [] : [clonedChildId];
        }),
        props: {
          ...node.props,
          x: isTop ? node.props.x + dx : node.props.x,
          component: isTop
            ? { kind: "component", status: "active", variant }
            : null,
        },
      } satisfies NodeRecord,
    ];
  });
}

function setFrameProps(component: StoredNode, width: number): NodeProps {
  return {
    ...DEFAULT_NODE_PROPS,
    label: component.props.label,
    x: component.props.x,
    y: component.props.y,
    width,
    height: component.props.height + SET_GAP * 2,
    fillColor: "transparent",
    strokeColor: SET_STROKE,
    strokeWidth: 1,
    dash: 4,
    borderRadius: 8,
    isLayout: true,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SET_GAP,
    isAllPadding: false,
    padding: SET_GAP,
    paddingTop: SET_GAP,
    paddingRight: SET_GAP,
    paddingBottom: SET_GAP,
    paddingLeft: SET_GAP,
  };
}

function grownSet(
  set: StoredNode,
  role: Extract<ComponentRole, { kind: "set" }>,
  component: StoredNode,
  clonedTopId: string,
  newValue: string,
): NodeRecord {
  const properties = role.properties.map((candidate, index) =>
    index === 0
      ? { ...candidate, values: [...candidate.values, newValue] }
      : candidate,
  );
  return {
    ...set,
    children: insertAllAt(set.children, [clonedTopId], null),
    props: {
      ...set.props,
      width: set.props.width + component.props.width + SET_GAP,
      component: { ...role, properties },
    },
  };
}

function addToSet(
  doc: DocumentState,
  page: PageState,
  component: StoredNode,
  set: StoredNode,
  command: AddVariantCommand,
): CommandResult {
  const role = set.props.component;
  if (role === null || role.kind !== "set") return rejected("unknown-node");
  const property = role.properties[0];
  if (property === undefined) return rejected("unknown-node");
  const clones = cloneVariant(
    page,
    component.id,
    command.idMap,
    set.id,
    [{ property: property.name, value: command.newValue }],
    0,
  );
  if (clones === null) return rejected("missing-id-map");
  if (clones.some((clone) => getNode(page, clone.id) !== null)) {
    return rejected("duplicate-id");
  }
  const clonedTop = clones[0];
  if (clonedTop === undefined) return rejected("missing-id-map");
  const added = putNodes(startEdit(page), clones);
  const withSet = putNode(
    added,
    grownSet(set, role, component, clonedTop.id, command.newValue),
  );
  return finishEdit(doc, withSet);
}

function newSet(
  component: StoredNode,
  command: AddVariantCommand,
  topId: string,
): NodeRecord {
  return {
    id: command.setId,
    kind: "FRAME",
    parentId: component.parentId,
    children: [component.id, topId],
    props: {
      ...setFrameProps(component, component.props.width * 2 + SET_GAP * 3),
      component: {
        kind: "set",
        status: "active",
        properties: [
          {
            name: command.propertyName,
            values: [command.firstValue, command.newValue],
            defaultValue: command.firstValue,
          },
        ],
      },
    },
  };
}

function movedIntoSet(
  component: StoredNode,
  role: Extract<ComponentRole, { kind: "component" }>,
  command: AddVariantCommand,
): NodeRecord {
  const first: VariantValue = {
    property: command.propertyName,
    value: command.firstValue,
  };
  return {
    ...component,
    parentId: command.setId,
    props: {
      ...component.props,
      x: SET_GAP,
      y: SET_GAP,
      component: { ...role, variant: [first] },
    },
  };
}

function wrapInSet(
  doc: DocumentState,
  page: PageState,
  component: StoredNode,
  command: AddVariantCommand,
): CommandResult {
  if (getNode(page, command.setId) !== null) return rejected("duplicate-id");
  const role = component.props.component;
  if (role === null || role.kind !== "component") {
    return rejected("unknown-node");
  }
  const clones = cloneVariant(
    page,
    component.id,
    command.idMap,
    command.setId,
    [{ property: command.propertyName, value: command.newValue }],
    0,
  );
  if (clones === null) return rejected("missing-id-map");
  if (clones.some((clone) => getNode(page, clone.id) !== null)) {
    return rejected("duplicate-id");
  }
  const [top, ...rest] = clones;
  if (top === undefined) return rejected("missing-id-map");
  const set = newSet(component, command, top.id);
  const edit = replaceChildren(
    putNodes(startEdit(page), [
      set,
      movedIntoSet(component, role, command),
      placedTopVariant(top, component),
      ...rest,
    ]),
    component.parentId,
    siblingsWithSet(page, component, set.id),
  );
  return finishEdit(doc, edit);
}

function placedTopVariant(top: NodeRecord, component: StoredNode): NodeRecord {
  return {
    ...top,
    props: {
      ...top.props,
      x: component.props.width + SET_GAP * 2,
      y: SET_GAP,
    },
  };
}

function siblingsWithSet(
  page: PageState,
  component: StoredNode,
  setId: string,
): readonly string[] {
  return childrenOf(startEdit(page), component.parentId).map((id) =>
    id === component.id ? setId : id,
  );
}

export function addVariant(
  doc: DocumentState,
  command: AddVariantCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const component = getNode(page, command.componentId);
  if (component === null || component.props.component?.kind !== "component") {
    return rejected("unknown-component");
  }
  const parent =
    component.parentId === null ? null : getNode(page, component.parentId);
  return parent !== null && parent.props.component?.kind === "set"
    ? addToSet(doc, page, component, parent, command)
    : wrapInSet(doc, page, component, command);
}

function placementReason(
  index: ComponentIndex,
  page: PageState,
  parentId: string | null,
  componentId: string,
): "cycle" | "too-deep" | null {
  const check = checkInstancePlacement(index, page, parentId, [componentId]);
  return check === "ok" ? null : check;
}

function instanceTree(
  command: InsertInstanceCommand,
  name: string,
  source: StoredNode,
): NodeTree {
  return {
    id: command.nodeId,
    kind: "INSTANCE",
    parentId: command.parentId,
    children: [],
    props: {
      ...DEFAULT_NODE_PROPS,
      label: name,
      x: command.x,
      y: command.y,
      width: source.props.width,
      height: source.props.height,
      instance: { componentId: command.componentId, overrides: [] },
    },
  };
}

export function insertInstance(
  doc: DocumentState,
  command: InsertInstanceCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const index = freshComponentIndex(doc);
  const entry = findComponent(index, command.componentId);
  const source = entry === null ? null : componentNode(index, entry);
  if (entry === null || source === null || entry.status !== "active") {
    return rejected("unknown-component");
  }
  const reason = placementReason(
    index,
    page,
    command.parentId,
    command.componentId,
  );
  if (reason !== null) return rejected(reason);
  return createNode(doc, {
    kind: "createNode",
    pageId: command.pageId,
    parentId: command.parentId,
    index: command.index,
    node: instanceTree(command, entry.name, source),
  });
}

function knownPaths(
  index: ComponentIndex,
  componentId: string,
): readonly string[] | null {
  const layers = componentLayers(index, componentId);
  return layers.length === 0 ? null : layers.map((layer) => layer.path);
}

function dropStale(
  overrides: readonly InstanceOverride[],
  paths: readonly string[] | null,
): readonly InstanceOverride[] {
  if (paths === null) return overrides;
  return overrides.filter((override) => paths.includes(override.path));
}

function sizeFromOverrides(
  props: NodeProps,
  overrides: readonly InstanceOverride[],
): Pick<NodeProps, "width" | "height"> {
  return overrides.reduce(
    (size, override) =>
      override.path === "" &&
      (override.prop === "width" || override.prop === "height")
        ? { ...size, [override.prop]: override.value }
        : size,
    { width: props.width, height: props.height },
  );
}

function replaceOverrides(
  doc: DocumentState,
  page: PageState,
  instance: StoredNode,
  overrides: readonly InstanceOverride[],
): CommandResult {
  const ref = instance.props.instance;
  if (ref === null) return rejected("not-an-instance");
  const record: NodeRecord = {
    ...instance,
    props: {
      ...instance.props,
      ...sizeFromOverrides(instance.props, overrides),
      instance: { ...ref, overrides },
    },
  };
  return finishEdit(doc, putNode(startEdit(page), record));
}

export function setOverrides(
  doc: DocumentState,
  command: SetOverridesCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const instance = findInstance(page, command.instanceId);
  if (instance === null || instance.props.instance === null) {
    return rejected("not-an-instance");
  }
  const ref = instance.props.instance;
  const paths = knownPaths(freshComponentIndex(doc), ref.componentId);
  if (
    paths !== null &&
    command.set.some((override) => !paths.includes(override.path))
  ) {
    return rejected("unknown-node");
  }
  const merged = mergeOverrides(ref.overrides, command.set, command.clear);
  return replaceOverrides(doc, page, instance, dropStale(merged, paths));
}

export function resetOverrides(
  doc: DocumentState,
  command: ResetOverridesCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const instance = findInstance(page, command.instanceId);
  if (instance === null || instance.props.instance === null) {
    return rejected("not-an-instance");
  }
  const keys = command.keys;
  const overrides =
    keys === null
      ? []
      : instance.props.instance.overrides.filter(
          (override) => !keys.some((key) => isSameKey(key, override)),
        );
  return replaceOverrides(doc, page, instance, overrides);
}

function swappedRecord(
  instance: StoredNode,
  label: string,
  source: StoredNode,
  ref: InstanceRef,
): NodeRecord {
  return withInstance(
    {
      ...instance,
      props: {
        ...instance.props,
        label,
        width: source.props.width,
        height: source.props.height,
      },
    },
    ref,
  );
}

function swapTo(
  doc: DocumentState,
  page: PageState,
  instance: StoredNode,
  componentId: string,
): CommandResult {
  const ref = instance.props.instance;
  if (ref === null) return rejected("not-an-instance");
  if (ref.componentId === componentId) return { kind: "ok", doc, changed: [] };
  const index = freshComponentIndex(doc);
  const entry = findComponent(index, componentId);
  const source = entry === null ? null : componentNode(index, entry);
  if (entry === null || source === null) return rejected("unknown-component");
  const reason = placementReason(index, page, instance.parentId, componentId);
  if (reason !== null) return rejected(reason);
  const overrides = remapOverrides(
    ref.overrides,
    componentLayers(index, ref.componentId),
    componentLayers(index, componentId),
  );
  const previous = findComponent(index, ref.componentId);
  const keepsLabel =
    previous === null || instance.props.label !== previous.name;
  const record = swappedRecord(
    instance,
    keepsLabel ? instance.props.label : entry.name,
    source,
    { componentId, overrides },
  );
  return finishEdit(
    doc,
    putNode(startEdit(page), {
      ...record,
      props: { ...record.props, ...sizeFromOverrides(record.props, overrides) },
    }),
  );
}

export function swapInstance(
  doc: DocumentState,
  command: SwapInstanceCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const instance = findInstance(page, command.instanceId);
  if (instance === null) return rejected("not-an-instance");
  return swapTo(doc, page, instance, command.componentId);
}

export function setInstanceVariant(
  doc: DocumentState,
  command: SetInstanceVariantCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const instance = findInstance(page, command.instanceId);
  if (instance === null || instance.props.instance === null) {
    return rejected("not-an-instance");
  }
  const index = freshComponentIndex(doc);
  const current = findComponent(index, instance.props.instance.componentId);
  if (current === null || current.setId === null) {
    return rejected("unknown-component");
  }
  const wanted = [
    ...current.variant.filter(
      (value) => value.property !== command.value.property,
    ),
    command.value,
  ];
  const target = findVariant(index, current.setId, wanted);
  if (target === null) return rejected("unknown-component");
  return swapTo(doc, page, instance, target.id);
}

export function detachInstance(
  doc: DocumentState,
  command: DetachInstanceCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const instance = getNode(page, command.instanceId);
  if (instance === null || instance.kind !== "INSTANCE") {
    return rejected("not-an-instance");
  }
  const tree = materializeInstance(
    freshComponentIndex(doc),
    page,
    instance,
    command.idMap,
  );
  if (tree === null) return rejected("missing-id-map");
  const records = treeToRecords(tree, instance.parentId);
  const hasClash = records.some(
    (record) => record.id !== instance.id && getNode(page, record.id) !== null,
  );
  if (hasClash) return rejected("duplicate-id");
  return finishEdit(doc, putNodes(startEdit(page), records));
}

export function restoreComponent(
  doc: DocumentState,
  command: RestoreComponentCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const node = getNode(page, command.componentId);
  const role = node === null ? null : node.props.component;
  if (node === null || role === null) return rejected("unknown-component");
  const parent = node.parentId === null ? null : getNode(page, node.parentId);
  const parentRole = parent === null ? null : parent.props.component;
  const restoredParent: readonly NodeRecord[] =
    parent !== null && parentRole !== null && parentRole.status === "deleted"
      ? [withRole(parent, { ...parentRole, status: "active" })]
      : [];
  return finishEdit(
    doc,
    putNodes(startEdit(page), [
      withRole(node, { ...role, status: "active" }),
      ...restoredParent,
    ]),
  );
}

export function syncInstancesCommand(
  doc: DocumentState,
  command: SyncInstancesCommand,
): CommandResult {
  if (getPage(doc, command.pageId) === null) return rejected("unknown-page");
  const synced = syncPageInstances(
    doc,
    command.pageId,
    createComponentCaches(),
  );
  return { kind: "ok", doc: synced.doc, changed: synced.changed };
}

export function resolveForDetach(
  doc: DocumentState,
  pageId: string,
  instanceId: string,
): readonly string[] {
  const page = getPage(doc, pageId);
  if (page === null) return [];
  const instance = getNode(page, instanceId);
  if (instance === null || instance.kind !== "INSTANCE") return [];
  const resolved = resolveInstance(freshComponentIndex(doc), page, instance);
  return Object.keys(resolved.nodes).filter((id) => id !== resolved.rootId);
}
