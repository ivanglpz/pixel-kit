import { applyCommands } from "../batch";
import { resolveForDetach } from "../commands/components";
import type { Command, RejectReason } from "../commands/types";
import { isInstanceChildId, parseNodeAddress } from "../components/address";
import {
  findComponent,
  findComponentSet,
  findVariant,
  freshComponentIndex,
  type ComponentEntry,
  type ComponentIndex,
} from "../components/index-components";
import { isOverridableOn, overridesAt } from "../components/overrides";
import { planPropsEdit } from "../components/plan-props-edit";
import { resolvedChild, resolveInstance } from "../components/resolve-instance";
import type { NodeAddress, PageRole, VariantValue } from "../components/types";
import { getNode, getPage, type DocumentState } from "../document";
import { DEFAULT_PAGE_COLOR } from "../factory";
import { collectSubtreeIds, topLevelIds } from "../tree";
import type { ImageRef, NodeKind, NodeProps, NodeTree } from "../types";
import type { BindableProp } from "../variables/types";
import {
  iconSourceKey,
  withIconColor,
  type AgentImageSource,
  type AgentPropPatch,
  type NodeDraft,
} from "./node-spec";
import {
  findModeByRef,
  lookupVariableRef,
  withIconVariableRefs,
  type AgentVariableRef,
} from "./variable-refs";

export const MAX_AGENT_CREATED_NODES = 5000;
export const REF_PREFIX = "$";
export const COMPONENTS_PAGE_NAME = "Components";
export const DEFAULT_VARIANT_PROPERTY = "Variant";
export const DEFAULT_FIRST_VARIANT = "Default";

export type AgentOperation =
  | {
      readonly kind: "create";
      readonly ref: string | null;
      readonly parent: string | null;
      readonly index: number | null;
      readonly node: NodeDraft;
    }
  | {
      readonly kind: "update";
      readonly target: string;
      readonly props: AgentPropPatch;
      readonly image: AgentImageSource | null;
      readonly variables: readonly AgentVariableRef[];
    }
  | { readonly kind: "delete"; readonly targets: readonly string[] }
  | {
      readonly kind: "move";
      readonly targets: readonly string[];
      readonly dx: number;
      readonly dy: number;
    }
  | {
      readonly kind: "reparent";
      readonly targets: readonly string[];
      readonly parent: string | null;
      readonly index: number | null;
    }
  | {
      readonly kind: "reorder";
      readonly target: string;
      readonly index: number;
    }
  | {
      readonly kind: "duplicate";
      readonly targets: readonly string[];
      readonly dx: number;
      readonly dy: number;
      readonly refs: readonly string[] | null;
    }
  | {
      readonly kind: "wrap_in_layout";
      readonly targets: readonly string[];
      readonly ref: string | null;
    }
  | {
      readonly kind: "create_page";
      readonly ref: string | null;
      readonly name: string;
      readonly color: string | null;
      readonly index: number | null;
      readonly role: PageRole;
    }
  | {
      readonly kind: "update_page";
      readonly page: string;
      readonly name: string | null;
      readonly color: string | null;
      readonly index: number | null;
      readonly variableMode: string | null;
    }
  | { readonly kind: "delete_page"; readonly page: string }
  | { readonly kind: "make_component"; readonly target: string }
  | {
      readonly kind: "add_variant";
      readonly target: string;
      readonly ref: string | null;
      readonly property: string | null;
      readonly firstValue: string | null;
      readonly value: string;
    }
  | {
      readonly kind: "insert_instance";
      readonly ref: string | null;
      readonly component: string;
      readonly variant: readonly VariantValue[];
      readonly parent: string | null;
      readonly index: number | null;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly kind: "swap_instance";
      readonly target: string;
      readonly component: string;
      readonly variant: readonly VariantValue[];
    }
  | { readonly kind: "detach_instance"; readonly target: string }
  | { readonly kind: "reset_overrides"; readonly target: string };

export interface AgentResources {
  readonly images: Readonly<Record<string, ImageRef>>;
  readonly icons: Readonly<Record<string, ImageRef>>;
}

export interface ToCommandsInput {
  readonly pageId: string | null;
  readonly operations: readonly AgentOperation[];
  readonly resources: AgentResources;
  readonly createId: () => string;
}

export type OperationErrorReason =
  | RejectReason
  | "unknown-ref"
  | "duplicate-ref"
  | "missing-image"
  | "missing-icon"
  | "unknown-variable-mode"
  | "too-many-nodes"
  | "components-page-exists"
  | "image-needs-instance-layer";

export type ToCommandsResult =
  | {
      readonly kind: "ok";
      readonly commands: readonly Command[];
      readonly created: Readonly<Record<string, string>>;
    }
  | {
      readonly kind: "error";
      readonly index: number;
      readonly reason: OperationErrorReason;
      readonly subject: string | null;
    };

interface Planned {
  readonly commands: readonly Command[];
  readonly refs: Readonly<Record<string, string>>;
  readonly createdCount: number;
}

interface OperationError {
  readonly kind: "error";
  readonly reason: OperationErrorReason;
  readonly subject: string | null;
}

type PlanResult =
  | { readonly kind: "ok"; readonly planned: Planned }
  | OperationError;

type Resolved<Value> =
  | { readonly kind: "ok"; readonly value: Value }
  | OperationError;

interface Running {
  readonly doc: DocumentState;
  readonly commands: readonly Command[];
  readonly refs: Readonly<Record<string, string>>;
  readonly createdCount: number;
  readonly changed: readonly string[];
}

interface Context {
  readonly input: ToCommandsInput;
  readonly state: Running;
}

function fail(
  reason: OperationErrorReason,
  subject: string | null,
): OperationError {
  return { kind: "error", reason, subject };
}

function planned(
  commands: readonly Command[],
  refs: Readonly<Record<string, string>>,
  createdCount: number,
): PlanResult {
  return { kind: "ok", planned: { commands, refs, createdCount } };
}

function resolveId(
  refs: Readonly<Record<string, string>>,
  target: string,
): Resolved<string> {
  if (!target.startsWith(REF_PREFIX)) return { kind: "ok", value: target };
  const name = target.slice(REF_PREFIX.length);
  const ref = Object.hasOwn(refs, name) ? refs[name] : undefined;
  return ref === undefined
    ? fail("unknown-ref", target)
    : { kind: "ok", value: ref };
}

function resolveIds(
  refs: Readonly<Record<string, string>>,
  targets: readonly string[],
): Resolved<readonly string[]> {
  return targets.reduce<Resolved<readonly string[]>>(
    (resolved, target) => {
      if (resolved.kind === "error") return resolved;
      const next = resolveId(refs, target);
      return next.kind === "ok"
        ? { kind: "ok", value: [...resolved.value, next.value] }
        : next;
    },
    { kind: "ok", value: [] },
  );
}

function resolveParent(
  refs: Readonly<Record<string, string>>,
  parent: string | null,
): Resolved<string | null> {
  return parent === null
    ? { kind: "ok", value: null }
    : resolveId(refs, parent);
}

function resolvePageId(context: Context): Resolved<string> {
  const { pageId } = context.input;
  if (pageId !== null) return resolveId(context.state.refs, pageId);
  const { currentPageId } = context.state.doc;
  return currentPageId === null
    ? fail("unknown-page", null)
    : { kind: "ok", value: currentPageId };
}

function findClashingRef(
  refs: Readonly<Record<string, string>>,
  names: readonly (string | null)[],
): string | null {
  const defined = names.flatMap((name) => (name === null ? [] : [name]));
  const clash = defined.find(
    (name, index) =>
      Object.hasOwn(refs, name) || defined.indexOf(name) !== index,
  );
  return clash === undefined ? null : clash;
}

function lookupSource(
  draft: NodeDraft,
  resources: AgentResources,
): Resolved<ImageRef | null> {
  if (draft.image !== null) {
    const image = Object.hasOwn(resources.images, draft.image.assetId)
      ? resources.images[draft.image.assetId]
      : undefined;
    return image === undefined
      ? fail("missing-image", draft.image.assetId)
      : { kind: "ok", value: image };
  }
  if (draft.icon !== null) {
    const key = iconSourceKey(draft.icon);
    const icon = Object.hasOwn(resources.icons, key)
      ? resources.icons[key]
      : undefined;
    return icon === undefined
      ? fail("missing-icon", key)
      : { kind: "ok", value: icon };
  }
  return { kind: "ok", value: null };
}

interface ResolvedBinding {
  readonly prop: BindableProp;
  readonly variableId: string | null;
}

function resolveVariableRef(
  context: Context,
  ref: AgentVariableRef,
): Resolved<ResolvedBinding> {
  if (ref.variable === null) {
    return { kind: "ok", value: { prop: ref.prop, variableId: null } };
  }
  const lookup = lookupVariableRef(
    context.state.doc.variables,
    ref.prop,
    ref.variable,
  );
  switch (lookup.kind) {
    case "ok":
      return {
        kind: "ok",
        value: { prop: ref.prop, variableId: lookup.variableId },
      };
    case "unknown-variable":
      return fail("unknown-variable", ref.variable);
    case "incompatible-variable":
      return fail(
        "incompatible-variable",
        `${ref.prop} ← ${ref.variable} (${lookup.type})`,
      );
  }
}

function resolveVariableRefs(
  context: Context,
  refs: readonly AgentVariableRef[],
): Resolved<readonly ResolvedBinding[]> {
  return refs.reduce<Resolved<readonly ResolvedBinding[]>>(
    (resolved, ref) => {
      if (resolved.kind === "error") return resolved;
      const next = resolveVariableRef(context, ref);
      return next.kind === "ok"
        ? { kind: "ok", value: [...resolved.value, next.value] }
        : next;
    },
    { kind: "ok", value: [] },
  );
}

function bindCommands(
  pageId: string,
  nodeIds: readonly string[],
  bindings: readonly ResolvedBinding[],
): readonly Command[] {
  if (nodeIds.length === 0) return [];
  return bindings.map((binding) => ({
    kind: "bindVariable",
    pageId,
    nodeIds,
    prop: binding.prop,
    variableId: binding.variableId,
  }));
}

function treeBindCommands(
  context: Context,
  pageId: string,
  draft: NodeDraft,
  tree: NodeTree,
): Resolved<readonly Command[]> {
  const own = resolveVariableRefs(context, draft.variables);
  if (own.kind === "error") return own;
  return draft.children.reduce<Resolved<readonly Command[]>>(
    (built, child, index) => {
      if (built.kind === "error") return built;
      const childTree = tree.children[index];
      if (childTree === undefined) return built;
      const nested = treeBindCommands(context, pageId, child, childTree);
      return nested.kind === "ok"
        ? { kind: "ok", value: [...built.value, ...nested.value] }
        : nested;
    },
    { kind: "ok", value: bindCommands(pageId, [tree.id], own.value) },
  );
}

function withSource(draft: NodeDraft, source: ImageRef | null): NodeProps {
  if (source === null) return draft.props;
  return {
    ...draft.props,
    image: source,
    width: draft.patch.width === undefined ? source.width : draft.patch.width,
    height:
      draft.patch.height === undefined ? source.height : draft.patch.height,
    label:
      draft.name === null && draft.kind === "ICON"
        ? source.name
        : draft.props.label,
  };
}

function buildTree(
  draft: NodeDraft,
  parentId: string | null,
  context: Context,
): Resolved<NodeTree> {
  const source = lookupSource(draft, context.input.resources);
  if (source.kind === "error") return source;
  const id = context.input.createId();
  const children = draft.children.reduce<Resolved<readonly NodeTree[]>>(
    (built, child) => {
      if (built.kind === "error") return built;
      const tree = buildTree(child, id, context);
      return tree.kind === "ok"
        ? { kind: "ok", value: [...built.value, tree.value] }
        : tree;
    },
    { kind: "ok", value: [] },
  );
  if (children.kind === "error") return children;
  return {
    kind: "ok",
    value: {
      id,
      kind: draft.kind,
      parentId,
      props: withSource(draft, source.value),
      children: children.value,
    },
  };
}

function countTree(tree: NodeTree): number {
  return tree.children.reduce((total, child) => total + countTree(child), 1);
}

function planCreate(
  context: Context,
  operation: Extract<AgentOperation, { kind: "create" }>,
): PlanResult {
  const clash = findClashingRef(context.state.refs, [operation.ref]);
  if (clash !== null) return fail("duplicate-ref", clash);
  const pageId = resolvePageId(context);
  if (pageId.kind === "error") return pageId;
  const parentId = resolveParent(context.state.refs, operation.parent);
  if (parentId.kind === "error") return parentId;
  const tree = buildTree(operation.node, parentId.value, context);
  if (tree.kind === "error") return tree;
  const count = countTree(tree.value);
  if (context.state.createdCount + count > MAX_AGENT_CREATED_NODES) {
    return fail("too-many-nodes", null);
  }
  const binds = treeBindCommands(
    context,
    pageId.value,
    operation.node,
    tree.value,
  );
  if (binds.kind === "error") return binds;
  return planned(
    [
      {
        kind: "createNode",
        pageId: pageId.value,
        parentId: parentId.value,
        index: operation.index,
        node: tree.value,
      },
      ...binds.value,
    ],
    operation.ref === null ? {} : { [operation.ref]: tree.value.id },
    count,
  );
}

function planNodeIds(
  context: Context,
  targets: readonly string[],
  build: (pageId: string, nodeIds: readonly string[]) => PlanResult,
): PlanResult {
  const pageId = resolvePageId(context);
  if (pageId.kind === "error") return pageId;
  const nodeIds = resolveIds(context.state.refs, targets);
  if (nodeIds.kind === "error") return nodeIds;
  return build(pageId.value, nodeIds.value);
}

function planNodeId(
  context: Context,
  target: string,
  build: (pageId: string, nodeId: string) => PlanResult,
): PlanResult {
  const pageId = resolvePageId(context);
  if (pageId.kind === "error") return pageId;
  const nodeId = resolveId(context.state.refs, target);
  if (nodeId.kind === "error") return nodeId;
  return build(pageId.value, nodeId.value);
}

function planReparent(
  context: Context,
  operation: Extract<AgentOperation, { kind: "reparent" }>,
): PlanResult {
  const parentId = resolveParent(context.state.refs, operation.parent);
  if (parentId.kind === "error") return parentId;
  return planNodeIds(context, operation.targets, (pageId, nodeIds) =>
    planned(
      [
        {
          kind: "reparent",
          pageId,
          nodeIds,
          parentId: parentId.value,
          index: operation.index,
        },
      ],
      {},
      0,
    ),
  );
}

function duplicateRefs(
  refNames: readonly string[],
  nodeIds: readonly string[],
  idMap: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    refNames.flatMap((name, index) => {
      const sourceId = nodeIds[index];
      const copyId =
        sourceId !== undefined && Object.hasOwn(idMap, sourceId)
          ? idMap[sourceId]
          : undefined;
      return copyId === undefined ? [] : [[name, copyId]];
    }),
  );
}

function planDuplicateIn(
  context: Context,
  operation: Extract<AgentOperation, { kind: "duplicate" }>,
  pageId: string,
  nodeIds: readonly string[],
): PlanResult {
  const page = getPage(context.state.doc, pageId);
  if (page === null) return fail("unknown-page", pageId);
  const missing = nodeIds.find((id) => !Object.hasOwn(page.nodes, id));
  if (missing !== undefined) return fail("unknown-node", missing);
  const sourceIds = topLevelIds(page, nodeIds).flatMap((id) =>
    collectSubtreeIds(page, id),
  );
  const idMap = Object.fromEntries(
    sourceIds.map((id) => [id, context.input.createId()]),
  );
  const count = sourceIds.length;
  if (context.state.createdCount + count > MAX_AGENT_CREATED_NODES) {
    return fail("too-many-nodes", null);
  }
  const refNames = operation.refs === null ? [] : operation.refs;
  return planned(
    [
      {
        kind: "duplicate",
        pageId,
        nodeIds,
        idMap,
        dx: operation.dx,
        dy: operation.dy,
      },
    ],
    duplicateRefs(refNames, nodeIds, idMap),
    count,
  );
}

function planDuplicate(
  context: Context,
  operation: Extract<AgentOperation, { kind: "duplicate" }>,
): PlanResult {
  const refNames = operation.refs === null ? [] : operation.refs;
  const clash = findClashingRef(context.state.refs, refNames);
  if (clash !== null) return fail("duplicate-ref", clash);
  return planNodeIds(context, operation.targets, (pageId, nodeIds) =>
    planDuplicateIn(context, operation, pageId, nodeIds),
  );
}

function planWrap(
  context: Context,
  operation: Extract<AgentOperation, { kind: "wrap_in_layout" }>,
): PlanResult {
  const clash = findClashingRef(context.state.refs, [operation.ref]);
  if (clash !== null) return fail("duplicate-ref", clash);
  return planNodeIds(context, operation.targets, (pageId, nodeIds) => {
    const groupId = context.input.createId();
    return planned(
      [{ kind: "groupInLayout", pageId, nodeIds, groupId }],
      operation.ref === null ? {} : { [operation.ref]: groupId },
      1,
    );
  });
}

function planCreatePage(
  context: Context,
  operation: Extract<AgentOperation, { kind: "create_page" }>,
): PlanResult {
  const clash = findClashingRef(context.state.refs, [operation.ref]);
  if (clash !== null) return fail("duplicate-ref", clash);
  if (operation.role === "components" && hasComponentsPage(context)) {
    return fail("components-page-exists", operation.name);
  }
  const pageId = context.input.createId();
  const color = operation.color === null ? DEFAULT_PAGE_COLOR : operation.color;
  const add: Command =
    operation.role === "components"
      ? { kind: "ensureComponentsPage", pageId, name: operation.name, color }
      : { kind: "addPage", pageId, name: operation.name, color };
  const reorder: readonly Command[] =
    operation.index === null
      ? []
      : [{ kind: "reorderPage", pageId, index: operation.index }];
  return planned(
    [add, ...reorder],
    operation.ref === null ? {} : { [operation.ref]: pageId },
    0,
  );
}

function planUpdatePage(
  context: Context,
  operation: Extract<AgentOperation, { kind: "update_page" }>,
): PlanResult {
  const pageId = resolveId(context.state.refs, operation.page);
  if (pageId.kind === "error") return pageId;
  const id = pageId.value;
  const rename: readonly Command[] =
    operation.name === null
      ? []
      : [{ kind: "renamePage", pageId: id, name: operation.name }];
  const recolor: readonly Command[] =
    operation.color === null
      ? []
      : [{ kind: "setPageColor", pageId: id, color: operation.color }];
  const reorder: readonly Command[] =
    operation.index === null
      ? []
      : [{ kind: "reorderPage", pageId: id, index: operation.index }];
  const mode = planVariableMode(context, id, operation.variableMode);
  if (mode.kind === "error") return mode;
  return planned([...rename, ...recolor, ...reorder, ...mode.value], {}, 0);
}

function planVariableMode(
  context: Context,
  pageId: string,
  variableMode: string | null,
): Resolved<readonly Command[]> {
  if (variableMode === null) return { kind: "ok", value: [] };
  const mode = findModeByRef(context.state.doc.variables, variableMode);
  return mode.kind === "unknown"
    ? fail("unknown-variable-mode", variableMode)
    : {
        kind: "ok",
        value: [{ kind: "setPageVariableMode", pageId, modeId: mode.modeId }],
      };
}

function isIconNode(context: Context, pageId: string, nodeId: string) {
  const page = getPage(context.state.doc, pageId);
  return page !== null && getNode(page, nodeId)?.kind === "ICON";
}

function setPropsByKind(
  context: Context,
  pageId: string,
  nodeIds: readonly string[],
  props: AgentPropPatch,
): readonly Command[] {
  const iconIds = nodeIds.filter((id) => isIconNode(context, pageId, id));
  const otherIds = nodeIds.filter((id) => !iconIds.includes(id));
  return [
    { nodeIds: iconIds, props: withIconColor(props) },
    { nodeIds: otherIds, props },
  ].flatMap((group) =>
    group.nodeIds.length === 0 || Object.keys(group.props).length === 0
      ? []
      : [{ kind: "setProps" as const, pageId, ...group }],
  );
}

function instanceComponentId(
  context: Context,
  pageId: string,
  nodeId: string,
): string | null {
  const address = parseNodeAddress(nodeId);
  if (address.kind !== "instance-child") return null;
  const page = getPage(context.state.doc, pageId);
  const instance = page === null ? null : getNode(page, address.instanceId);
  const ref = instance === null ? null : instance.props.instance;
  return ref === null ? null : ref.componentId;
}

function virtualKind(
  context: Context,
  index: ComponentIndex,
  pageId: string,
  virtualId: string,
): NodeKind | null {
  const address = parseNodeAddress(virtualId);
  if (address.kind !== "instance-child") return null;
  const page = getPage(context.state.doc, pageId);
  const instance = page === null ? null : getNode(page, address.instanceId);
  if (page === null || instance === null) return null;
  const child = resolvedChild(
    resolveInstance(index, page, instance),
    virtualId,
  );
  return child === null ? null : child.kind;
}

function overrideImage(
  context: Context,
  image: AgentImageSource | null,
): Resolved<ImageRef | null> {
  if (image === null) return { kind: "ok", value: null };
  const { images } = context.input.resources;
  const source = Object.hasOwn(images, image.assetId)
    ? images[image.assetId]
    : undefined;
  return source === undefined
    ? fail("missing-image", image.assetId)
    : { kind: "ok", value: source };
}

function planVirtualUpdate(
  context: Context,
  operation: Extract<AgentOperation, { kind: "update" }>,
  pageId: string,
  virtualId: string,
): PlanResult {
  const nodeIds = [virtualId];
  const subject = instanceComponentId(context, pageId, virtualId);
  if (operation.variables.length > 0) return fail("not-overridable", subject);
  const index = freshComponentIndex(context.state.doc);
  const layers = nodeIds.filter(isInstanceChildId).map((id) => ({
    id,
    kind: virtualKind(context, index, pageId, id),
  }));
  const missing = layers.find((layer) => layer.kind === null);
  if (missing !== undefined) return fail("unknown-node", missing.id);
  const image = overrideImage(context, operation.image);
  if (image.kind === "error") return image;
  const props =
    image.value === null
      ? operation.props
      : { ...operation.props, image: image.value };
  const keys = Object.keys(props);
  const kinds = layers.flatMap((layer) =>
    layer.kind === null ? [] : [layer.kind],
  );
  if (!kinds.every((kind) => keys.every((key) => isOverridableOn(kind, key)))) {
    return fail("not-overridable", subject);
  }
  const plan = planPropsEdit(pageId, nodeIds, props);
  return plan.kind === "ok"
    ? planned(plan.commands, {}, 0)
    : fail(plan.reason, subject);
}

function planUpdate(
  context: Context,
  operation: Extract<AgentOperation, { kind: "update" }>,
): PlanResult {
  const plain = resolveVariableRefs(context, operation.variables);
  if (plain.kind === "error") return plain;
  const icon = resolveVariableRefs(
    context,
    withIconVariableRefs(operation.variables),
  );
  if (icon.kind === "error") return icon;
  return planNodeId(context, operation.target, (pageId, nodeId) => {
    const nodeIds = [nodeId];
    if (isInstanceChildId(nodeId)) {
      return planVirtualUpdate(context, operation, pageId, nodeId);
    }
    if (operation.image !== null) {
      return fail("image-needs-instance-layer", operation.target);
    }
    const iconIds = nodeIds.filter((id) => isIconNode(context, pageId, id));
    const otherIds = nodeIds.filter((id) => !iconIds.includes(id));
    return planned(
      [
        ...setPropsByKind(context, pageId, nodeIds, operation.props),
        ...bindCommands(pageId, iconIds, icon.value),
        ...bindCommands(pageId, otherIds, plain.value),
      ],
      {},
      0,
    );
  });
}

function hasComponentsPage(context: Context): boolean {
  return context.state.doc.pages.some((page) => page.role === "components");
}

function resolveComponent(
  context: Context,
  index: ComponentIndex,
  target: string,
  variant: readonly VariantValue[],
): Resolved<string> {
  const id = resolveId(context.state.refs, target);
  if (id.kind === "error") return id;
  if (findComponent(index, id.value) !== null) return id;
  if (findComponentSet(index, id.value) === null) {
    return fail("unknown-component", target);
  }
  const chosen = findVariant(index, id.value, variant);
  return chosen === null
    ? fail("unknown-component", target)
    : { kind: "ok", value: chosen.id };
}

function planMakeComponent(
  context: Context,
  operation: Extract<AgentOperation, { kind: "make_component" }>,
): PlanResult {
  return planNodeId(context, operation.target, (pageId, nodeId) => {
    const ensure: readonly Command[] = hasComponentsPage(context)
      ? []
      : [
          {
            kind: "ensureComponentsPage",
            pageId: context.input.createId(),
            name: COMPONENTS_PAGE_NAME,
            color: DEFAULT_PAGE_COLOR,
          },
        ];
    return planned(
      [...ensure, { kind: "makeComponent", pageId, nodeId }],
      {},
      0,
    );
  });
}

function findVariantSource(
  context: Context,
  targetId: string,
): ComponentEntry | null {
  const index = freshComponentIndex(context.state.doc);
  const set = findComponentSet(index, targetId);
  const sourceId = set === null ? targetId : set.variantIds[0];
  return sourceId === undefined ? null : findComponent(index, sourceId);
}

function variantCommand(
  context: Context,
  operation: Extract<AgentOperation, { kind: "add_variant" }>,
  entry: ComponentEntry,
  idMap: Readonly<Record<string, string>>,
): Command {
  return {
    kind: "addVariant",
    pageId: entry.pageId,
    componentId: entry.id,
    setId: context.input.createId(),
    idMap,
    propertyName:
      operation.property === null
        ? DEFAULT_VARIANT_PROPERTY
        : operation.property,
    firstValue:
      operation.firstValue === null
        ? DEFAULT_FIRST_VARIANT
        : operation.firstValue,
    newValue: operation.value,
  };
}

function planAddVariant(
  context: Context,
  operation: Extract<AgentOperation, { kind: "add_variant" }>,
): PlanResult {
  const clash = findClashingRef(context.state.refs, [operation.ref]);
  if (clash !== null) return fail("duplicate-ref", clash);
  const target = resolveId(context.state.refs, operation.target);
  if (target.kind === "error") return target;
  const entry = findVariantSource(context, target.value);
  if (entry === null) return fail("unknown-component", operation.target);
  const page = getPage(context.state.doc, entry.pageId);
  if (page === null) return fail("unknown-page", entry.pageId);
  const sourceIds = collectSubtreeIds(page, entry.id);
  if (context.state.createdCount + sourceIds.length > MAX_AGENT_CREATED_NODES) {
    return fail("too-many-nodes", null);
  }
  const idMap = Object.fromEntries(
    sourceIds.map((id) => [id, context.input.createId()]),
  );
  const newRootId = idMap[entry.id];
  if (newRootId === undefined) return fail("unknown-component", entry.id);
  return planned(
    [variantCommand(context, operation, entry, idMap)],
    operation.ref === null ? {} : { [operation.ref]: newRootId },
    sourceIds.length,
  );
}

function planInsertInstance(
  context: Context,
  operation: Extract<AgentOperation, { kind: "insert_instance" }>,
): PlanResult {
  const clash = findClashingRef(context.state.refs, [operation.ref]);
  if (clash !== null) return fail("duplicate-ref", clash);
  const pageId = resolvePageId(context);
  if (pageId.kind === "error") return pageId;
  const parentId = resolveParent(context.state.refs, operation.parent);
  if (parentId.kind === "error") return parentId;
  const componentId = resolveComponent(
    context,
    freshComponentIndex(context.state.doc),
    operation.component,
    operation.variant,
  );
  if (componentId.kind === "error") return componentId;
  if (context.state.createdCount + 1 > MAX_AGENT_CREATED_NODES) {
    return fail("too-many-nodes", null);
  }
  const nodeId = context.input.createId();
  return planned(
    [
      {
        kind: "insertInstance",
        pageId: pageId.value,
        parentId: parentId.value,
        index: operation.index,
        nodeId,
        componentId: componentId.value,
        x: operation.x,
        y: operation.y,
      },
    ],
    operation.ref === null ? {} : { [operation.ref]: nodeId },
    1,
  );
}

function planSwapInstance(
  context: Context,
  operation: Extract<AgentOperation, { kind: "swap_instance" }>,
): PlanResult {
  const componentId = resolveComponent(
    context,
    freshComponentIndex(context.state.doc),
    operation.component,
    operation.variant,
  );
  if (componentId.kind === "error") return componentId;
  return planNodeId(context, operation.target, (pageId, instanceId) =>
    planned(
      [
        {
          kind: "swapInstance",
          pageId,
          instanceId,
          componentId: componentId.value,
        },
      ],
      {},
      0,
    ),
  );
}

function planDetachInstance(
  context: Context,
  operation: Extract<AgentOperation, { kind: "detach_instance" }>,
): PlanResult {
  return planNodeId(context, operation.target, (pageId, instanceId) => {
    const sourceIds = resolveForDetach(context.state.doc, pageId, instanceId);
    if (
      context.state.createdCount + sourceIds.length >
      MAX_AGENT_CREATED_NODES
    ) {
      return fail("too-many-nodes", null);
    }
    const idMap = Object.fromEntries(
      sourceIds.map((id) => [id, context.input.createId()]),
    );
    return planned(
      [{ kind: "detachInstance", pageId, instanceId, idMap }],
      {},
      sourceIds.length,
    );
  });
}

function planResetInstanceChild(
  context: Context,
  pageId: string,
  address: Extract<NodeAddress, { kind: "instance-child" }>,
): PlanResult {
  const page = getPage(context.state.doc, pageId);
  const instance = page === null ? null : getNode(page, address.instanceId);
  const ref = instance === null ? null : instance.props.instance;
  if (ref === null) return fail("not-an-instance", address.instanceId);
  const keys = overridesAt(ref.overrides, address.path).map((override) => ({
    path: override.path,
    prop: override.prop,
  }));
  return planned(
    [
      {
        kind: "resetOverrides",
        pageId,
        instanceId: address.instanceId,
        keys,
      },
    ],
    {},
    0,
  );
}

function planResetOverrides(
  context: Context,
  operation: Extract<AgentOperation, { kind: "reset_overrides" }>,
): PlanResult {
  return planNodeId(context, operation.target, (pageId, targetId) => {
    const address = parseNodeAddress(targetId);
    if (address.kind === "stored") {
      return planned(
        [
          {
            kind: "resetOverrides",
            pageId,
            instanceId: address.id,
            keys: null,
          },
        ],
        {},
        0,
      );
    }
    return planResetInstanceChild(context, pageId, address);
  });
}

type OperationOf<Kind extends AgentOperation["kind"]> = Extract<
  AgentOperation,
  { kind: Kind }
>;

type OperationMap = {
  readonly [O in AgentOperation as O["kind"]]: O;
};

type Planners = {
  readonly [K in keyof OperationMap]: (
    context: Context,
    operation: OperationMap[K],
  ) => PlanResult;
};

function planDelete(
  context: Context,
  operation: OperationOf<"delete">,
): PlanResult {
  return planNodeIds(context, operation.targets, (pageId, nodeIds) =>
    planned([{ kind: "deleteNodes", pageId, nodeIds }], {}, 0),
  );
}

function planMove(
  context: Context,
  operation: OperationOf<"move">,
): PlanResult {
  return planNodeIds(context, operation.targets, (pageId, nodeIds) =>
    planned(
      [
        {
          kind: "moveBy",
          pageId,
          nodeIds,
          dx: operation.dx,
          dy: operation.dy,
        },
      ],
      {},
      0,
    ),
  );
}

function planReorder(
  context: Context,
  operation: OperationOf<"reorder">,
): PlanResult {
  return planNodeId(context, operation.target, (pageId, nodeId) =>
    planned(
      [{ kind: "reorder", pageId, nodeId, index: operation.index }],
      {},
      0,
    ),
  );
}

function planDeletePage(
  context: Context,
  operation: OperationOf<"delete_page">,
): PlanResult {
  const pageId = resolveId(context.state.refs, operation.page);
  return pageId.kind === "error"
    ? pageId
    : planned([{ kind: "deletePage", pageId: pageId.value }], {}, 0);
}

const PLANNERS: Planners = {
  create: planCreate,
  update: planUpdate,
  delete: planDelete,
  move: planMove,
  reparent: planReparent,
  reorder: planReorder,
  duplicate: planDuplicate,
  wrap_in_layout: planWrap,
  create_page: planCreatePage,
  update_page: planUpdatePage,
  delete_page: planDeletePage,
  make_component: planMakeComponent,
  add_variant: planAddVariant,
  insert_instance: planInsertInstance,
  swap_instance: planSwapInstance,
  detach_instance: planDetachInstance,
  reset_overrides: planResetOverrides,
};

function planOperation<K extends keyof OperationMap>(
  context: Context,
  kind: K,
  operation: OperationMap[K],
): PlanResult {
  return PLANNERS[kind](context, operation);
}

type Step =
  | { readonly kind: "ok"; readonly state: Running }
  | Extract<ToCommandsResult, { kind: "error" }>;

function stepOperation(
  input: ToCommandsInput,
  step: Step,
  operation: AgentOperation,
  index: number,
): Step {
  if (step.kind === "error") return step;
  const plan = planOperation(
    { input, state: step.state },
    operation.kind,
    operation,
  );
  if (plan.kind === "error") {
    return { kind: "error", index, reason: plan.reason, subject: plan.subject };
  }
  const applied = applyCommands(step.state.doc, plan.planned.commands);
  if (applied.kind === "rejected") {
    return { kind: "error", index, reason: applied.reason, subject: null };
  }
  return {
    kind: "ok",
    state: {
      doc: applied.doc,
      commands: [...step.state.commands, ...plan.planned.commands],
      refs: { ...step.state.refs, ...plan.planned.refs },
      createdCount: step.state.createdCount + plan.planned.createdCount,
      changed: [...step.state.changed, ...applied.changed],
    },
  };
}

function componentLayerIds(doc: DocumentState): readonly string[] {
  return Object.values(freshComponentIndex(doc).components).flatMap((entry) => {
    const page = getPage(doc, entry.pageId);
    return page === null ? [] : collectSubtreeIds(page, entry.id);
  });
}

function instanceSyncCommands(
  before: DocumentState,
  after: DocumentState,
  changed: readonly string[],
): readonly Command[] {
  const layerIds = [...componentLayerIds(before), ...componentLayerIds(after)];
  if (!changed.some((id) => layerIds.includes(id))) return [];
  const { usages } = freshComponentIndex(after);
  return usages
    .map((usage) => usage.pageId)
    .filter((pageId, index, pageIds) => pageIds.indexOf(pageId) === index)
    .map((pageId): Command => ({ kind: "syncInstances", pageId }));
}

export function toCommands(
  doc: DocumentState,
  input: ToCommandsInput,
): ToCommandsResult {
  const result = input.operations.reduce<Step>(
    (step, operation, index) => stepOperation(input, step, operation, index),
    {
      kind: "ok",
      state: { doc, commands: [], refs: {}, createdCount: 0, changed: [] },
    },
  );
  return result.kind === "error"
    ? result
    : {
        kind: "ok",
        commands: [
          ...result.state.commands,
          ...instanceSyncCommands(doc, result.state.doc, result.state.changed),
        ],
        created: result.state.refs,
      };
}
