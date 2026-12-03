import {
  getNode,
  isPagePending,
  type NodeRecord,
  type PageState,
  type StoredNode,
} from "../document";
import { DEFAULT_NODE_PROPS } from "../factory";
import { layoutSubtree } from "../layout/run";
import type { NodeProps } from "../types";
import { resolveNodeProps } from "../variables/resolve";
import type { VariableIndex } from "../variables/types";
import { instanceChildId, joinPath, prefixPath } from "./address";
import {
  findComponent,
  type ComponentEntry,
  type ComponentIndex,
} from "./index-components";
import {
  applyOverrides,
  joinNamePath,
  overridesAt,
  rebaseOverrides,
  type ComponentLayer,
} from "./overrides";
import {
  MAX_INSTANCE_DEPTH,
  type InstanceOverride,
  type InstanceStatus,
  type OverridableProp,
} from "./types";

export interface ResolvedNode extends StoredNode {
  readonly sourceId: string;
  readonly path: string;
  readonly overridden: readonly OverridableProp[];
}

export interface ResolvedInstance {
  readonly status: InstanceStatus;
  readonly componentId: string | null;
  readonly rootId: string;
  readonly nodes: Readonly<Record<string, ResolvedNode>>;
  readonly layers: readonly ComponentLayer[];
}

type Dependency =
  | {
      readonly kind: "node";
      readonly pageId: string;
      readonly nodeId: string;
      readonly node: StoredNode | null;
    }
  | {
      readonly kind: "component";
      readonly componentId: string;
      readonly pageId: string | null;
    };

interface Expansion {
  readonly status: InstanceStatus;
  readonly nodes: readonly ResolvedNode[];
  readonly layers: readonly ComponentLayer[];
  readonly deps: readonly Dependency[];
}

interface ExpandInput {
  readonly index: ComponentIndex;
  readonly modeId: string | null;
  readonly topId: string;
  readonly host: NodeRecord;
  readonly componentId: string | null;
  readonly overrides: readonly InstanceOverride[];
  readonly basePath: string;
  readonly trail: readonly string[];
  readonly depth: number;
}

export interface ResolveMemoEntry {
  readonly modeId: string | null;
  readonly variables: VariableIndex;
  readonly deps: readonly Dependency[];
  readonly result: ResolvedInstance;
}

const PLACEHOLDER_STROKE = "#a3a3a3";

const INSTANCE_OWN_PROPS = [
  "label",
  "x",
  "y",
  "copyX",
  "copyY",
  "offsetX",
  "offsetY",
  "offsetCopyX",
  "offsetCopyY",
  "rotation",
  "visible",
  "isLocked",
  "fillContainerWidth",
  "fillContainerHeight",
] as const satisfies readonly (keyof NodeProps)[];

function pickOwnProps(host: NodeProps): Partial<NodeProps> {
  return Object.fromEntries(INSTANCE_OWN_PROPS.map((key) => [key, host[key]]));
}

function pageOf(index: ComponentIndex, pageId: string): PageState | null {
  const page = Object.hasOwn(index.pages, pageId)
    ? index.pages[pageId]
    : undefined;
  if (page === undefined) return null;
  return isPagePending(page) ? null : page;
}

function readNode(
  index: ComponentIndex,
  pageId: string,
  nodeId: string,
): StoredNode | null {
  const page = pageOf(index, pageId);
  return page === null ? null : getNode(page, nodeId);
}

function sizeOf(
  host: NodeRecord,
  source: NodeProps,
  overrides: readonly InstanceOverride[],
): Pick<NodeProps, "width" | "height"> {
  const rootOverrides = overridesAt(overrides, "");
  const width = rootOverrides.find((override) => override.prop === "width");
  const height = rootOverrides.find((override) => override.prop === "height");
  const hostWidth = host.props.fillContainerWidth
    ? host.props.width
    : source.width;
  const hostHeight = host.props.fillContainerHeight
    ? host.props.height
    : source.height;
  return {
    width:
      width !== undefined && width.prop === "width" ? width.value : hostWidth,
    height:
      height !== undefined && height.prop === "height"
        ? height.value
        : hostHeight,
  };
}

function cleanProps(props: NodeProps): NodeProps {
  return { ...props, component: null, instance: null, isComponent: false };
}

function placeholder(
  input: ExpandInput,
  status: InstanceStatus,
  deps: readonly Dependency[],
): Expansion {
  const id = instanceChildId(input.topId, input.basePath);
  const node: ResolvedNode = {
    id,
    kind: "FRAME",
    parentId: null,
    children: [],
    version: 0,
    sourceId: input.host.id,
    path: input.basePath,
    overridden: [],
    props: {
      ...DEFAULT_NODE_PROPS,
      ...pickOwnProps(input.host.props),
      width: input.host.props.width,
      height: input.host.props.height,
      fillColor: "transparent",
      strokeColor: PLACEHOLDER_STROKE,
      strokeWidth: 1,
      dash: 4,
    },
  };
  return { status, nodes: [node], layers: [], deps };
}

function overriddenProps(
  overrides: readonly InstanceOverride[],
): readonly OverridableProp[] {
  return overrides.map((override) => override.prop);
}

interface WalkInput {
  readonly expand: ExpandInput;
  readonly entry: ComponentEntry;
  readonly source: StoredNode;
  readonly localPath: string;
  readonly namePath: string;
}

function walk(input: WalkInput): Expansion {
  const { expand, entry, source, localPath } = input;
  const path = prefixPath(expand.basePath, localPath);
  const id = instanceChildId(expand.topId, path);
  const isRoot = localPath === "";
  const local = overridesAt(expand.overrides, localPath);
  const nodeDep: Dependency = {
    kind: "node",
    pageId: entry.pageId,
    nodeId: source.id,
    node: source,
  };

  if (!isRoot && source.kind === "INSTANCE") {
    const nested = expandInstance({
      ...expand,
      host: source,
      componentId:
        source.props.instance === null
          ? null
          : source.props.instance.componentId,
      overrides: [
        ...(source.props.instance === null
          ? []
          : source.props.instance.overrides),
        ...rebaseOverrides(expand.overrides, localPath),
      ],
      basePath: path,
      trail: [...expand.trail, entry.id],
      depth: expand.depth + 1,
    });
    return {
      ...nested,
      layers: [
        { path: localPath, namePath: input.namePath, id: source.id },
        ...nested.layers.flatMap((layer) =>
          layer.path === ""
            ? []
            : [
                {
                  ...layer,
                  path: joinPath(localPath, layer.path),
                  namePath: joinNamePath(input.namePath, layer.namePath),
                },
              ],
        ),
      ],
      deps: [nodeDep, ...nested.deps],
    };
  }

  const resolved = resolveNodeProps(
    source.kind,
    source.props,
    expand.index.variables,
    expand.modeId,
  );
  const base = isRoot
    ? {
        ...resolved,
        ...pickOwnProps(expand.host.props),
        ...sizeOf(expand.host, resolved, expand.overrides),
      }
    : resolved;
  const props = cleanProps(applyOverrides(base, local));

  const children = source.children.flatMap((childId) => {
    const child = readNode(expand.index, entry.pageId, childId);
    return [
      {
        dep: {
          kind: "node",
          pageId: entry.pageId,
          nodeId: childId,
          node: child,
        } satisfies Dependency,
        child,
      },
    ];
  });
  const expanded = children.flatMap(({ child }) =>
    child === null
      ? []
      : [
          walk({
            expand,
            entry,
            source: child,
            localPath: joinPath(localPath, child.id),
            namePath: joinNamePath(input.namePath, child.props.label),
          }),
        ],
  );
  const node: ResolvedNode = {
    id,
    kind: source.kind,
    parentId: null,
    children: expanded.flatMap((child) => {
      const [first] = child.nodes;
      return first === undefined ? [] : [first.id];
    }),
    version: source.version,
    sourceId: source.id,
    path,
    overridden: overriddenProps(local),
    props,
  };
  return {
    status: expanded.reduce(
      (status, child) => worstStatus(status, child.status),
      "ok" as InstanceStatus,
    ),
    nodes: [node, ...expanded.flatMap((child) => child.nodes)],
    layers: [
      { path: localPath, namePath: input.namePath, id: source.id },
      ...expanded.flatMap((child) => child.layers),
    ],
    deps: [
      nodeDep,
      ...children.map(({ dep }) => dep),
      ...expanded.flatMap((child) => child.deps),
    ],
  };
}

function worstStatus(
  current: InstanceStatus,
  next: InstanceStatus,
): InstanceStatus {
  if (next === "cycle" || next === "too-deep") return next;
  return current;
}

function expandInstance(input: ExpandInput): Expansion {
  if (input.componentId === null) return placeholder(input, "missing", []);
  const entry = findComponent(input.index, input.componentId);
  const componentDep: Dependency = {
    kind: "component",
    componentId: input.componentId,
    pageId: entry === null ? null : entry.pageId,
  };
  if (entry === null) return placeholder(input, "missing", [componentDep]);
  if (input.trail.includes(entry.id)) {
    return placeholder(input, "cycle", [componentDep]);
  }
  if (input.depth > MAX_INSTANCE_DEPTH) {
    return placeholder(input, "too-deep", [componentDep]);
  }
  const source = readNode(input.index, entry.pageId, entry.id);
  if (source === null) return placeholder(input, "missing", [componentDep]);
  const expansion = walk({
    expand: input,
    entry,
    source,
    localPath: "",
    namePath: "",
  });
  return { ...expansion, deps: [componentDep, ...expansion.deps] };
}

function linkParents(
  nodes: readonly ResolvedNode[],
): Readonly<Record<string, ResolvedNode>> {
  const parents = Object.fromEntries(
    nodes.flatMap((node) => node.children.map((childId) => [childId, node.id])),
  );
  return Object.fromEntries(
    nodes.map((node) => {
      const parentId = Object.hasOwn(parents, node.id)
        ? parents[node.id]
        : undefined;
      return [node.id, parentId === undefined ? node : { ...node, parentId }];
    }),
  );
}

function needsLayout(
  root: ResolvedNode,
  overrides: readonly InstanceOverride[],
  source: StoredNode | null,
): boolean {
  if (overrides.length > 0) return true;
  return (
    source !== null &&
    (source.props.width !== root.props.width ||
      source.props.height !== root.props.height)
  );
}

function runLayout(
  hostPage: PageState,
  rootId: string,
  nodes: Readonly<Record<string, ResolvedNode>>,
): Readonly<Record<string, ResolvedNode>> {
  const page: PageState = { ...hostPage, rootIds: [rootId], nodes };
  const moved = layoutSubtree(page, rootId);
  if (moved.length === 0) return nodes;
  return {
    ...nodes,
    ...Object.fromEntries(
      moved.flatMap((record) => {
        const current = Object.hasOwn(nodes, record.id)
          ? nodes[record.id]
          : undefined;
        return current === undefined
          ? []
          : [[record.id, { ...current, props: record.props }]];
      }),
    ),
  };
}

function isFresh(index: ComponentIndex, deps: readonly Dependency[]): boolean {
  return deps.every((dep) => {
    if (dep.kind === "component") {
      const entry = findComponent(index, dep.componentId);
      return (entry === null ? null : entry.pageId) === dep.pageId;
    }
    return readNode(index, dep.pageId, dep.nodeId) === dep.node;
  });
}

function computeInstance(
  index: ComponentIndex,
  hostPage: PageState,
  instance: StoredNode,
): { readonly result: ResolvedInstance; readonly deps: readonly Dependency[] } {
  const ref = instance.props.instance;
  const overrides = ref === null ? [] : ref.overrides;
  const expansion = expandInstance({
    index,
    modeId: hostPage.variableModeId,
    topId: instance.id,
    host: instance,
    componentId: ref === null ? null : ref.componentId,
    overrides,
    basePath: "",
    trail: [],
    depth: 1,
  });
  const linked = linkParents(expansion.nodes);
  const root = linked[instance.id];
  const entry = ref === null ? null : findComponent(index, ref.componentId);
  const source =
    entry === null ? null : readNode(index, entry.pageId, entry.id);
  const nodes =
    expansion.status === "ok" &&
    root !== undefined &&
    needsLayout(root, overrides, source)
      ? runLayout(hostPage, instance.id, linked)
      : linked;
  return {
    result: {
      status: expansion.status,
      componentId: entry === null ? null : entry.id,
      rootId: instance.id,
      nodes,
      layers: expansion.layers,
    },
    deps: expansion.deps,
  };
}

export function resolveInstance(
  index: ComponentIndex,
  hostPage: PageState,
  instance: StoredNode,
): ResolvedInstance {
  const cached = index.caches.resolved.get(instance);
  if (
    cached !== undefined &&
    cached.modeId === hostPage.variableModeId &&
    cached.variables === index.variables &&
    isFresh(index, cached.deps)
  ) {
    return cached.result;
  }
  const computed = computeInstance(index, hostPage, instance);
  index.caches.resolved.set(instance, {
    modeId: hostPage.variableModeId,
    variables: index.variables,
    deps: computed.deps,
    result: computed.result,
  });
  return computed.result;
}

export function componentLayers(
  index: ComponentIndex,
  componentId: string,
): readonly ComponentLayer[] {
  const entry = findComponent(index, componentId);
  if (entry === null) return [];
  const source = readNode(index, entry.pageId, entry.id);
  if (source === null) return [];
  return expandInstance({
    index,
    modeId: null,
    topId: entry.id,
    host: source,
    componentId,
    overrides: [],
    basePath: "",
    trail: [],
    depth: 1,
  }).layers;
}

export function resolvedChild(
  resolved: ResolvedInstance,
  id: string,
): ResolvedNode | null {
  return Object.hasOwn(resolved.nodes, id)
    ? (resolved.nodes[id] ?? null)
    : null;
}
