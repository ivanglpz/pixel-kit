import { applyCommands } from "../batch";
import type { Command, RejectReason } from "../commands/types";
import { getNode, getPage, type DocumentState } from "../document";
import { DEFAULT_PAGE_COLOR } from "../factory";
import { collectSubtreeIds, topLevelIds } from "../tree";
import type { ImageRef, NodeProps, NodeTree } from "../types";
import type { BindableProp } from "../variables/types";
import {
  iconSourceKey,
  withIconColor,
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
    }
  | {
      readonly kind: "update_page";
      readonly page: string;
      readonly name: string | null;
      readonly color: string | null;
      readonly index: number | null;
      readonly variableMode: string | null;
    }
  | { readonly kind: "delete_page"; readonly page: string };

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
  | "too-many-nodes";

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
  return Object.hasOwn(refs, name)
    ? { kind: "ok", value: refs[name] }
    : fail("unknown-ref", target);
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
    return Object.hasOwn(resources.images, draft.image.assetId)
      ? { kind: "ok", value: resources.images[draft.image.assetId] }
      : fail("missing-image", draft.image.assetId);
  }
  if (draft.icon !== null) {
    const key = iconSourceKey(draft.icon);
    return Object.hasOwn(resources.icons, key)
      ? { kind: "ok", value: resources.icons[key] }
      : fail("missing-icon", key);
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
      const nested = treeBindCommands(
        context,
        pageId,
        child,
        tree.children[index],
      );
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

function planDuplicate(
  context: Context,
  operation: Extract<AgentOperation, { kind: "duplicate" }>,
): PlanResult {
  const refNames = operation.refs === null ? [] : operation.refs;
  const clash = findClashingRef(context.state.refs, refNames);
  if (clash !== null) return fail("duplicate-ref", clash);
  return planNodeIds(context, operation.targets, (pageId, nodeIds) => {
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
    const refs = Object.fromEntries(
      refNames.flatMap((name, index) =>
        index < nodeIds.length && Object.hasOwn(idMap, nodeIds[index])
          ? [[name, idMap[nodeIds[index]]]]
          : [],
      ),
    );
    const count = sourceIds.length;
    if (context.state.createdCount + count > MAX_AGENT_CREATED_NODES) {
      return fail("too-many-nodes", null);
    }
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
      refs,
      count,
    );
  });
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
  const pageId = context.input.createId();
  const color = operation.color === null ? DEFAULT_PAGE_COLOR : operation.color;
  const add: Command = {
    kind: "addPage",
    pageId,
    name: operation.name,
    color,
  };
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
  return planNodeIds(context, [operation.target], (pageId, nodeIds) => {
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

function planOperation(
  context: Context,
  operation: AgentOperation,
): PlanResult {
  switch (operation.kind) {
    case "create":
      return planCreate(context, operation);
    case "update":
      return planUpdate(context, operation);
    case "delete":
      return planNodeIds(context, operation.targets, (pageId, nodeIds) =>
        planned([{ kind: "deleteNodes", pageId, nodeIds }], {}, 0),
      );
    case "move":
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
    case "reparent":
      return planReparent(context, operation);
    case "reorder":
      return planNodeIds(context, [operation.target], (pageId, [nodeId]) =>
        planned(
          [{ kind: "reorder", pageId, nodeId, index: operation.index }],
          {},
          0,
        ),
      );
    case "duplicate":
      return planDuplicate(context, operation);
    case "wrap_in_layout":
      return planWrap(context, operation);
    case "create_page":
      return planCreatePage(context, operation);
    case "update_page":
      return planUpdatePage(context, operation);
    case "delete_page": {
      const pageId = resolveId(context.state.refs, operation.page);
      return pageId.kind === "error"
        ? pageId
        : planned([{ kind: "deletePage", pageId: pageId.value }], {}, 0);
    }
  }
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
  const plan = planOperation({ input, state: step.state }, operation);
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
    },
  };
}

export function toCommands(
  doc: DocumentState,
  input: ToCommandsInput,
): ToCommandsResult {
  const result = input.operations.reduce<Step>(
    (step, operation, index) => stepOperation(input, step, operation, index),
    { kind: "ok", state: { doc, commands: [], refs: {}, createdCount: 0 } },
  );
  return result.kind === "error"
    ? result
    : {
        kind: "ok",
        commands: result.state.commands,
        created: result.state.refs,
      };
}
